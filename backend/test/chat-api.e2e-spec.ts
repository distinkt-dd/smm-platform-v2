import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import EmbeddedPostgres from 'embedded-postgres';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { PolzaClient } from '../src/modules/ai/polza.client.js';
import { AppModule } from '../src/app.module.js';
import { EnvConfig } from '../src/common/configurations/env/env.service.js';
import { corsOptions } from '../src/common/configurations/env/cors.js';
import { findFreePort } from './support/free-port.js';

/**
 * API диалогов и вложений (задача #41).
 *
 * Приложение поднимается целиком: HTTP-маршруты, `JwtAuthGuard`,
 * `ValidationPipe`, multer, сервисы, репозиторий, локальное хранилище и
 * настоящий PostgreSQL с миграциями. Проверяются статусы и тела ответов,
 * валидация, одинаковый `404` для чужого, отсутствующего и битого `id`,
 * изоляция пользователей, повтор `clientId`, лимиты вложений и выдача файла
 * только владельцу.
 */

const POSTGRES_USER = 'postgres';
const POSTGRES_PASSWORD = 'password';
const JWT_SECRET = 'test-secret';

const DIALOGS_PATH = '/me/dialogs';
const ATTACHMENTS_PATH = '/me/attachments';

const BACKEND_ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');

const DATABASE_DIR = join(
  fileURLToPath(new URL('.', import.meta.url)),
  '..',
  '.tmp',
  'pg-e2e',
  randomUUID(),
);

const UPLOAD_DIR = join(
  fileURLToPath(new URL('.', import.meta.url)),
  '..',
  '.tmp',
  'uploads-e2e',
  randomUUID(),
);

const DIALOG_BODY = {
  title: 'Сторис про уход',
  description: 'Мягкий тон, без сложных терминов',
  workType: 'STORIES',
};

/** Маленький PNG: содержимое не важно, важен тип и размер. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');

function messagesPath(dialogId: string): string {
  return `${DIALOGS_PATH}/${dialogId}/messages`;
}

/** Применяет миграции из `prisma/migrations` к временной базе. */
function applyMigrations(databaseUrl: string): void {
  execFileSync(
    process.execPath,
    [
      join(BACKEND_ROOT, 'node_modules', 'prisma', 'build', 'index.js'),
      'migrate',
      'deploy',
    ],
    {
      cwd: BACKEND_ROOT,
      // dotenv внутри prisma.config.ts не перезапишет уже заданный DATABASE_URL,
      // поэтому миграция уходит именно во временную базу.
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: 'pipe',
    },
  );
}

function cookieToken(response: { headers: Record<string, unknown> }): string {
  const cookies = response.headers['set-cookie'] as string[];
  return cookies
    .find((cookie) => cookie.startsWith('access_token='))!
    .split(';')[0]
    .slice('access_token='.length);
}

describe('API диалогов и вложений (e2e)', () => {
  let app: INestApplication;
  let postgres: EmbeddedPostgres;
  const complete = vi.fn<PolzaClient['complete']>();

  const uniqueEmail = () => `${randomUUID()}@example.com`;

  beforeAll(async () => {
    await mkdir(dirname(DATABASE_DIR), { recursive: true });
    await mkdir(UPLOAD_DIR, { recursive: true });

    const postgresPort = await findFreePort();
    const databaseUrl = `postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@127.0.0.1:${postgresPort}/postgres?schema=public`;

    postgres = new EmbeddedPostgres({
      databaseDir: DATABASE_DIR,
      port: postgresPort,
      user: POSTGRES_USER,
      password: POSTGRES_PASSWORD,
      persistent: false,
      initdbFlags: ['--encoding=UTF8', '--locale=C'],
      onLog: () => {},
      onError: (message) => console.error(message),
    });

    await postgres.initialise();
    await postgres.start();
    applyMigrations(databaseUrl);

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PolzaClient)
      .useValue({ complete })
      .overrideProvider(EnvConfig)
      .useValue({ databaseUrl, jwtSecret: JWT_SECRET, uploadDir: UPLOAD_DIR })
      .compile();

    app = moduleRef.createNestApplication();
    app.enableCors(corsOptions);

    // Та же настройка, что в backend/src/main.ts: e2e должен проверять
    // приложение с реальной валидацией, а не без неё.
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

    await app.init();
  }, 180_000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (postgres) {
      await postgres.stop();
    }
    await rm(UPLOAD_DIR, { recursive: true, force: true });
  }, 60_000);

  const server = () => app.getHttpServer();

  /** Регистрирует пользователя и возвращает Bearer-токен его сессии. */
  async function registerAndLogin(): Promise<string> {
    const credentials = { email: uniqueEmail(), password: 'password123' };

    await request(server())
      .post('/auth/register')
      .send(credentials)
      .expect(201);

    const login = await request(server())
      .post('/auth/login')
      .send(credentials)
      .expect(200);

    return cookieToken(login);
  }

  /** Создаёт диалог от имени пользователя с указанным токеном. */
  async function createDialog(token: string, body = DIALOG_BODY) {
    return await request(server())
      .post(DIALOGS_PATH)
      .set('Authorization', `Bearer ${token}`)
      .send(body)
      .expect(201);
  }

  it('сохраняет правку сообщения владельца вместе с вложениями', async () => {
    const token = await registerAndLogin();
    const outsider = await registerAndLogin();
    const { body: dialog } = await createDialog(token);
    const { body: other } = await createDialog(token);
    const { body: original } = await request(server())
      .post(messagesPath(dialog.id))
      .set('Authorization', `Bearer ${token}`)
      .field('clientId', randomUUID())
      .attach('photo', PNG, 'reference.png')
      .expect(201);

    const patch = (dialogId = dialog.id, auth = token) =>
      request(server())
        .patch(`${messagesPath(dialogId)}/${original.id}`)
        .set('Authorization', `Bearer ${auth}`);

    await patch(dialog.id, outsider).send({ text: 'Чужая правка' }).expect(404);
    await patch(other.id).send({ text: 'Другой диалог' }).expect(404);
    await patch().send({ text: '   ' }).expect(400);
    await patch().send({ text: 'x'.repeat(2001) }).expect(400);

    const { body: edited } = await patch()
      .send({ text: '  Добавили описание  ' })
      .expect(200);
    expect(edited).toEqual({ ...original, text: 'Добавили описание' });

    const { body: history } = await request(server())
      .get(messagesPath(dialog.id))
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(history).toEqual([edited]);
  });

  it('генерирует уточнение и черновик, проверяет владельца, фото и параллельный повтор', async () => {
    complete.mockReset();
    const token = await registerAndLogin();
    const outsider = await registerAndLogin();
    const { body: dialog } = await createDialog(token, {
      ...DIALOG_BODY,
      workType: 'POST',
    });
    const { body: other } = await createDialog(token, {
      ...DIALOG_BODY,
      workType: 'POST',
    });
    const api = (dialogId: string, auth = token) =>
      request(server())
        .post(`${DIALOGS_PATH}/${dialogId}/post-generation`)
        .set('Authorization', `Bearer ${auth}`);
    const send = (dialogId: string) =>
      request(server())
        .post(messagesPath(dialogId))
        .set('Authorization', `Bearer ${token}`)
        .field('clientId', randomUUID());
    const brief = 'Пост о цветовой палитре маникюра';
    await send(dialog.id).field('text', brief).expect(201);

    const draftEntered = Promise.withResolvers<void>();
    const draftResponse = Promise.withResolvers<string>();
    complete.mockResolvedValueOnce(
      '{"kind":"clarification","text":"Какой тон выбрать?"}',
    );
    const textAttempt = { clientId: randomUUID(), photoIds: [] };
    await api(dialog.id, outsider).send(textAttempt).expect(404);
    await api(dialog.id).send(textAttempt).expect(200);
    expect(complete).toHaveBeenCalledTimes(1);
    expect(complete).toHaveBeenCalledWith(
      expect.stringContaining('JSON-объект'),
      [
        expect.objectContaining({
          type: 'text',
          text: expect.stringContaining(brief),
        }),
      ],
    );

    const { body: imageMessage } = await send(dialog.id)
      .field('text', 'Спокойный тон. Возьми это фото для обложки.')
      .attach('photo', PNG, { filename: 'cover.png', contentType: 'image/png' })
      .expect(201);
    const photoId: string = imageMessage.attachments[0].id;
    const imageAttempt = { clientId: randomUUID(), photoIds: [photoId] };
    await api(other.id).send(imageAttempt).expect(400);
    expect(complete).toHaveBeenCalledTimes(1);
    complete.mockImplementationOnce(async () => {
      draftEntered.resolve();
      return draftResponse.promise;
    });

    const first = api(dialog.id)
      .send(imageAttempt)
      .expect(200)
      .then((response) => response);
    const entered = await Promise.race([
      draftEntered.promise.then(() => true),
      first.then(() => false),
    ]);
    expect(entered).toBe(true);
    try {
      await api(dialog.id).send(imageAttempt).expect(202);
      expect(complete).toHaveBeenCalledTimes(2);
      expect(complete.mock.calls[1][1]).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            type: 'text',
            text: expect.stringContaining('Какой тон выбрать?'),
          }),
          {
            type: 'image_url',
            image_url: {
              url: `data:image/png;base64,${PNG.toString('base64')}`,
            },
          },
        ]),
      );
    } finally {
      draftResponse.resolve(
        JSON.stringify({
          kind: 'draft',
          text: 'Спокойная палитра маникюра.',
          photos: [{ id: photoId, role: 'Обложка' }],
        }),
      );
      await first;
    }
    const original = await first;
    const replay = await api(dialog.id).send(imageAttempt).expect(200);
    expect(replay.body).toEqual(original.body);

    const failed = { clientId: randomUUID(), photoIds: [] };
    complete.mockResolvedValueOnce('{"kind":"draft","text":""}');
    await api(dialog.id).send(failed).expect(502);
    await api(dialog.id).send(failed).expect(409);
    expect(complete).toHaveBeenCalledTimes(3);

    const history = await request(server())
      .get(messagesPath(dialog.id))
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(history.body.map(({ role }: { role: string }) => role)).toEqual([
      'USER',
      'ASSISTANT',
      'USER',
      'ASSISTANT',
    ]);
    expect(history.body[2].attachments[0].id).toBe(photoId);
    expect(history.body[3]).toMatchObject({
      id: original.body.messageId,
      text: 'Спокойная палитра маникюра.',
      postGeneration: {
        kind: 'draft',
        photoIds: [photoId],
        photos: [{ id: photoId, role: 'Обложка' }],
      },
    });
  });

  it('отклоняет генерацию для STORIES и удаляет незавершённую попытку вместе с диалогом', async () => {
    complete.mockReset();
    const token = await registerAndLogin();
    const { body: stories } = await createDialog(token);
    const { body: dialog } = await createDialog(token, {
      ...DIALOG_BODY,
      workType: 'POST',
    });
    const authorization = `Bearer ${token}`;
    const attempt = { clientId: randomUUID(), photoIds: [] };
    const generate = (id: string) =>
      request(server())
        .post(`${DIALOGS_PATH}/${id}/post-generation`)
        .set('Authorization', authorization)
        .send(attempt);

    await generate(stories.id).expect(400);
    expect(complete).not.toHaveBeenCalled();
    await request(server())
      .post(messagesPath(dialog.id))
      .set('Authorization', authorization)
      .send({ text: 'Текст брифа', clientId: randomUUID() })
      .expect(201);

    const entered = Promise.withResolvers<void>();
    const completed = Promise.withResolvers<string>();
    complete.mockImplementationOnce(async () => {
      entered.resolve();
      return completed.promise;
    });
    const pending = generate(dialog.id)
      .expect(404)
      .then((response) => response);
    const started = await Promise.race([
      entered.promise.then(() => true),
      pending.then(() => false),
    ]);
    expect(started).toBe(true);
    try {
      await request(server())
        .delete(`${DIALOGS_PATH}/${dialog.id}`)
        .set('Authorization', authorization)
        .expect(204);
    } finally {
      completed.resolve('{"kind":"draft","text":"Текст поста"}');
      await pending;
    }
    await generate(dialog.id).expect(404);
    expect(complete).toHaveBeenCalledTimes(1);
  });

  it('не открывает маршруты без сессии', async () => {
    await request(server()).get(DIALOGS_PATH).expect(401);
    await request(server()).post(DIALOGS_PATH).send(DIALOG_BODY).expect(401);
    await request(server()).patch(`${DIALOGS_PATH}/${randomUUID()}`).send({ title: 'Новое' }).expect(401);
    await request(server()).delete(`${DIALOGS_PATH}/${randomUUID()}`).expect(401);
    await request(server()).get(messagesPath('not-a-uuid')).expect(401);
    await request(server())
      .post(messagesPath('not-a-uuid'))
      .field('clientId', randomUUID())
      .expect(401);
    await request(server())
      .get(`${ATTACHMENTS_PATH}/${randomUUID()}`)
      .expect(401);
  });

  it('создаёт, читает, изменяет и удаляет диалог', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;

    const empty = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(empty.body).toEqual([]);

    const created = await createDialog(token);
    expect(created.body).toEqual({
      id: expect.any(String),
      title: 'Сторис про уход',
      description: 'Мягкий тон, без сложных терминов',
      workType: 'STORIES',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });

    const dialogs = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(dialogs.body).toEqual([created.body]);

    const updated = await request(server())
      .patch(`${DIALOGS_PATH}/${created.body.id}`)
      .set('Authorization', auth)
      .send({ title: 'Рилс про уход', workType: 'REELS', description: '' })
      .expect(200);
    expect(updated.body).toMatchObject({
      id: created.body.id,
      title: 'Рилс про уход',
      description: null,
      workType: 'REELS',
    });

    await request(server())
      .delete(`${DIALOGS_PATH}/${created.body.id}`)
      .set('Authorization', auth)
      .expect(204);

    await request(server())
      .get(messagesPath(created.body.id))
      .set('Authorization', auth)
      .expect(404);

    const afterDelete = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(afterDelete.body).toEqual([]);
  });

  it('отклоняет некорректные поля диалога и пустое изменение', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;

    const invalid = [
      { ...DIALOG_BODY, title: 'аб' },
      { ...DIALOG_BODY, title: 'б'.repeat(61) },
      { ...DIALOG_BODY, description: 'а'.repeat(501) },
      { ...DIALOG_BODY, workType: 'VIDEO' },
      { title: DIALOG_BODY.title },
      {},
    ];

    for (const body of invalid) {
      const response = await request(server())
        .post(DIALOGS_PATH)
        .set('Authorization', auth)
        .send(body)
        .expect(400);
      expect(response.body.message).toEqual(expect.any(Array));
    }

    // Описание необязательно: диалог с одним названием и типом создаётся.
    await createDialog(token, {
      title: 'Без описания',
      workType: 'POST',
    });

    const created = await createDialog(token);

    const emptyPatch = await request(server())
      .patch(`${DIALOGS_PATH}/${created.body.id}`)
      .set('Authorization', auth)
      .send({})
      .expect(400);
    expect(emptyPatch.body.message).toBe(
      'Нужно передать хотя бы одно поле для изменения!',
    );

    await request(server())
      .patch(`${DIALOGS_PATH}/${created.body.id}`)
      .set('Authorization', auth)
      .send({ title: 'аб' })
      .expect(400);

    const dialogs = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(dialogs.body).toHaveLength(2);
  });

  it('отправляет текст, читает историю и не дублирует повтор clientId', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;
    const created = await createDialog(token);
    const dialogId = created.body.id as string;
    const clientId = randomUUID();

    const sent = await request(server())
      .post(messagesPath(dialogId))
      .set('Authorization', auth)
      .field('text', '  Сделаем три сторис  ')
      .field('clientId', clientId)
      .expect(201);

    expect(sent.body).toEqual({
      id: expect.any(String),
      role: 'USER',
      text: 'Сделаем три сторис',
      createdAt: expect.any(String),
      attachments: [],
    });

    const repeated = await request(server())
      .post(messagesPath(dialogId))
      .set('Authorization', auth)
      .field('text', 'Другой текст')
      .field('clientId', clientId)
      .expect(200);
    expect(repeated.body.id).toBe(sent.body.id);
    expect(repeated.body.text).toBe('Сделаем три сторис');

    const emptyText = await request(server())
      .post(messagesPath(dialogId))
      .set('Authorization', auth)
      .field('text', '   ')
      .field('clientId', randomUUID())
      .expect(400);
    expect(emptyText.body.message).toBe(
      'Текст сообщения не должен быть пустым!',
    );

    const history = await request(server())
      .get(messagesPath(dialogId))
      .set('Authorization', auth)
      .expect(200);
    expect(history.body).toHaveLength(1);
  });

  it('принимает сообщение из одного файла без текста', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;
    const created = await createDialog(token);

    const sent = await request(server())
      .post(messagesPath(created.body.id))
      .set('Authorization', auth)
      .field('clientId', randomUUID())
      .attach('files', PDF, { filename: 'brief.pdf', contentType: 'application/pdf' })
      .expect(201);

    expect(sent.body.text).toBe('');
    expect(sent.body.attachments).toEqual([
      {
        id: expect.any(String),
        kind: 'FILE',
        fileName: 'brief.pdf',
        mimeType: 'application/pdf',
        size: PDF.length,
        url: expect.stringMatching(/^\/me\/attachments\//),
      },
    ]);
  });

  it('хранит фото и файл, проверяет лимиты сообщения', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;
    const created = await createDialog(token);
    const dialogId = created.body.id as string;

    const sent = await request(server())
      .post(messagesPath(dialogId))
      .set('Authorization', auth)
      .field('text', 'Референс и бриф')
      .field('clientId', randomUUID())
      .attach('photo', PNG, { filename: 'reference.png', contentType: 'image/png' })
      .attach('files', PDF, { filename: 'brief.pdf', contentType: 'application/pdf' })
      .expect(201);

    expect(sent.body.attachments.map((item: { kind: string }) => item.kind)).toEqual([
      'PHOTO',
      'FILE',
    ]);

    const album = await request(server())
      .post(messagesPath(dialogId))
      .set('Authorization', auth)
      .field('clientId', randomUUID())
      .attach('photo', PNG, { filename: 'one.png', contentType: 'image/png' })
      .attach('photo', PNG, { filename: 'two.png', contentType: 'image/png' })
      .expect(201);
    expect(album.body.attachments.map(({ fileName }: { fileName: string }) => fileName).sort()).toEqual([
      'one.png',
      'two.png',
    ]);

    // Четвёртый файл в сообщении отклоняет multer.
    const fourFiles = request(server())
      .post(messagesPath(dialogId))
      .set('Authorization', auth)
      .field('clientId', randomUUID());
    for (let index = 0; index < 4; index += 1) {
      fourFiles.attach('files', PDF, {
        filename: `file-${index}.pdf`,
        contentType: 'application/pdf',
      });
    }
    await fourFiles.expect(400);
  });

  it('не даёт превысить лимиты диалога: 10 фото и 3 файла', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;
    const created = await createDialog(token);
    const dialogId = created.body.id as string;

    for (let index = 0; index < 10; index += 1) {
      await request(server())
        .post(messagesPath(dialogId))
        .set('Authorization', auth)
        .field('clientId', randomUUID())
        .attach('photo', PNG, {
          filename: `reference-${index}.png`,
          contentType: 'image/png',
        })
        .expect(201);
    }

    const extraPhoto = await request(server())
      .post(messagesPath(dialogId))
      .set('Authorization', auth)
      .field('clientId', randomUUID())
      .attach('photo', PNG, { filename: 'extra.png', contentType: 'image/png' })
      .expect(400);
    expect(extraPhoto.body.message).toBe(
      'В диалоге уже 10 фото-референсов — больше прикрепить нельзя!',
    );

    for (let index = 0; index < 3; index += 1) {
      await request(server())
        .post(messagesPath(dialogId))
        .set('Authorization', auth)
        .field('clientId', randomUUID())
        .attach('files', PDF, {
          filename: `file-${index}.pdf`,
          contentType: 'application/pdf',
        })
        .expect(201);
    }

    const extraFile = await request(server())
      .post(messagesPath(dialogId))
      .set('Authorization', auth)
      .field('clientId', randomUUID())
      .attach('files', PDF, { filename: 'extra.pdf', contentType: 'application/pdf' })
      .expect(400);
    expect(extraFile.body.message).toBe(
      'В диалоге уже 3 файла — больше прикрепить нельзя!',
    );
  });

  it('выдаёт вложение только владельцу', async () => {
    const ownerToken = await registerAndLogin();
    const strangerToken = await registerAndLogin();
    const created = await createDialog(ownerToken);

    const sent = await request(server())
      .post(messagesPath(created.body.id))
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('clientId', randomUUID())
      .attach('photo', PNG, { filename: 'reference.png', contentType: 'image/png' })
      .expect(201);

    const url = sent.body.attachments[0].url as string;

    const own = await request(server())
      .get(url)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(own.headers['content-type']).toBe('image/png');
    expect(own.headers['content-length']).toBe(String(PNG.length));
    expect(own.headers['content-disposition']).toContain('inline');
    expect(own.headers['x-content-type-options']).toBe('nosniff');

    await request(server())
      .get(url)
      .set('Authorization', `Bearer ${strangerToken}`)
      .expect(404);

    await request(server())
      .get(`${ATTACHMENTS_PATH}/${randomUUID()}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(404);

    const brokenId = await request(server())
      .get(`${ATTACHMENTS_PATH}/not-a-uuid`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(404);
    expect(brokenId.body.message).toBe('Вложение не найдено!');
  });

  it('удаляет диалог вместе с сообщениями и файлами', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;
    const created = await createDialog(token);
    const dialogId = created.body.id as string;

    const sent = await request(server())
      .post(messagesPath(dialogId))
      .set('Authorization', auth)
      .field('clientId', randomUUID())
      .attach('photo', PNG, { filename: 'reference.png', contentType: 'image/png' })
      .expect(201);
    const url = sent.body.attachments[0].url as string;

    await request(server())
      .delete(`${DIALOGS_PATH}/${dialogId}`)
      .set('Authorization', auth)
      .expect(204);

    await request(server())
      .get(url)
      .set('Authorization', auth)
      .expect(404);
    await request(server())
      .delete(`${DIALOGS_PATH}/${dialogId}`)
      .set('Authorization', auth)
      .expect(404);
  });

  it('изолирует диалоги двух пользователей', async () => {
    const ownerToken = await registerAndLogin();
    const strangerToken = await registerAndLogin();
    const created = await createDialog(ownerToken);
    const dialogId = created.body.id as string;

    await request(server())
      .get(messagesPath(dialogId))
      .set('Authorization', `Bearer ${strangerToken}`)
      .expect(404);

    await request(server())
      .post(messagesPath(dialogId))
      .set('Authorization', `Bearer ${strangerToken}`)
      .field('text', 'Чужое сообщение')
      .field('clientId', randomUUID())
      .expect(404);

    await request(server())
      .patch(`${DIALOGS_PATH}/${dialogId}`)
      .set('Authorization', `Bearer ${strangerToken}`)
      .send({ title: 'Чужое изменение' })
      .expect(404);

    await request(server())
      .delete(`${DIALOGS_PATH}/${dialogId}`)
      .set('Authorization', `Bearer ${strangerToken}`)
      .expect(404);

    const ownerDialogs = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(ownerDialogs.body).toHaveLength(1);

    const strangerDialogs = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', `Bearer ${strangerToken}`)
      .expect(200);
    expect(strangerDialogs.body).toEqual([]);
  });

  it('отвечает одинаковым 404 на чужой, отсутствующий и битый id', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;

    const responses = await Promise.all([
      request(server())
        .get(messagesPath(randomUUID()))
        .set('Authorization', auth)
        .expect(404),
      request(server())
        .get(messagesPath('not-a-uuid'))
        .set('Authorization', auth)
        .expect(404),
      request(server())
        .post(messagesPath('not-a-uuid'))
        .set('Authorization', auth)
        .field('text', 'Текст')
        .field('clientId', randomUUID())
        .expect(404),
      request(server())
        .patch(`${DIALOGS_PATH}/not-a-uuid`)
        .set('Authorization', auth)
        .send({ title: 'Новое' })
        .expect(404),
      request(server())
        .delete(`${DIALOGS_PATH}/not-a-uuid`)
        .set('Authorization', auth)
        .expect(404),
    ]);

    for (const response of responses) {
      expect(response.body).toEqual({
        statusCode: 404,
        message: 'Диалог не найден!',
        error: 'Not Found',
      });
    }
  });

  it('сортирует диалоги по последней активности', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;

    const first = await createDialog(token, { ...DIALOG_BODY, title: 'Первый диалог' });
    await delay(10);
    const second = await createDialog(token, { ...DIALOG_BODY, title: 'Второй диалог' });
    await delay(10);

    await request(server())
      .post(messagesPath(first.body.id))
      .set('Authorization', auth)
      .field('text', 'Продолжение')
      .field('clientId', randomUUID())
      .expect(201);

    const dialogs = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', auth)
      .expect(200);

    expect(dialogs.body.map((dialog: { id: string }) => dialog.id)).toEqual([
      first.body.id,
      second.body.id,
    ]);
  });

  it('игнорирует лишние поля тела благодаря whitelist', async () => {
    const token = await registerAndLogin();

    const created = await request(server())
      .post(DIALOGS_PATH)
      .set('Authorization', `Bearer ${token}`)
      .send({ ...DIALOG_BODY, userId: 'чужой-владелец', id: 'чужой-id' })
      .expect(201);

    expect(created.body).not.toHaveProperty('userId');
    expect(created.body.id).not.toBe('чужой-id');
  });

  it('принимает браузерный запрос с cookie и CSRF-заголовком', async () => {
    const credentials = { email: uniqueEmail(), password: 'password123' };
    const agent = request.agent(server());

    await agent.post('/auth/register').send(credentials).expect(201);
    await agent.post('/auth/login').send(credentials).expect(200);

    // Изменяющий запрос с cookie без CSRF-заголовка отклоняется guard'ом.
    await agent
      .post(DIALOGS_PATH)
      .set('Origin', 'http://localhost:5173')
      .send(DIALOG_BODY)
      .expect(403);

    const created = await agent
      .post(DIALOGS_PATH)
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Protection', '1')
      .send(DIALOG_BODY)
      .expect(201);

    await agent
      .post(messagesPath(created.body.id))
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Protection', '1')
      .field('text', 'Из браузера')
      .field('clientId', randomUUID())
      .expect(201);

    const history = await agent
      .get(messagesPath(created.body.id))
      .expect(200);
    expect(history.body).toHaveLength(1);
  });
});

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
