import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import EmbeddedPostgres from 'embedded-postgres';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { EnvConfig } from '../src/common/configurations/env/env.service.js';
import { corsOptions } from '../src/common/configurations/env/cors.js';
import { findFreePort } from './support/free-port.js';

/**
 * API текстовых диалогов (issue #39).
 *
 * Приложение поднимается целиком: HTTP-маршруты, `JwtAuthGuard`,
 * `ValidationPipe`, сервис, репозиторий и настоящий PostgreSQL с миграциями.
 * Поэтому здесь проверяются статусы, тела ответов, валидация тела и пути,
 * одинаковый `404` для чужого, отсутствующего и битого `id`, изоляция
 * пользователей и повтор запроса с тем же `clientId`.
 */

const POSTGRES_USER = 'postgres';
const POSTGRES_PASSWORD = 'password';
const JWT_SECRET = 'test-secret';

const DIALOGS_PATH = '/me/dialogs';

const BACKEND_ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');

const DATABASE_DIR = join(
  fileURLToPath(new URL('.', import.meta.url)),
  '..',
  '.tmp',
  'pg-e2e',
  randomUUID(),
);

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

describe('API текстовых диалогов (e2e)', () => {
  let app: INestApplication;
  let postgres: EmbeddedPostgres;

  const uniqueEmail = () => `${randomUUID()}@example.com`;

  beforeAll(async () => {
    await mkdir(dirname(DATABASE_DIR), { recursive: true });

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
      .overrideProvider(EnvConfig)
      .useValue({ databaseUrl, jwtSecret: JWT_SECRET })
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
  async function createDialog(
    token: string,
    text = 'Первое сообщение',
    clientId = randomUUID(),
  ) {
    return await request(server())
      .post(DIALOGS_PATH)
      .set('Authorization', `Bearer ${token}`)
      .send({ text, clientId })
      .expect(201);
  }

  it('не открывает маршруты без сессии', async () => {
    await request(server()).get(DIALOGS_PATH).expect(401);
    await request(server())
      .post(DIALOGS_PATH)
      .send({ text: 'Текст', clientId: randomUUID() })
      .expect(401);

    // Guard проверяет сессию раньше параметров: битый id без токена — тоже 401.
    await request(server())
      .get(messagesPath('not-a-uuid'))
      .expect(401);
    await request(server())
      .post(messagesPath('not-a-uuid'))
      .send({ text: 'Текст', clientId: randomUUID() })
      .expect(401);
  });

  it('создаёт диалог с первым сообщением, читает список и продолжает историю', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;

    const empty = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(empty.body).toEqual([]);

    const created = await request(server())
      .post(DIALOGS_PATH)
      .set('Authorization', auth)
      .send({ text: '  Сделаем\n три   сторис  ', clientId: randomUUID() })
      .expect(201);

    // Ровно поля контракта: владелец и `clientId` остаются внутри сервера.
    expect(created.body).toEqual({
      dialog: {
        id: expect.any(String),
        title: 'Сделаем три сторис',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
      message: {
        id: expect.any(String),
        role: 'USER',
        text: 'Сделаем\n три   сторис',
        createdAt: expect.any(String),
      },
    });

    const dialogs = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(dialogs.body).toEqual([created.body.dialog]);

    const dialogId = created.body.dialog.id as string;
    const sent = await request(server())
      .post(messagesPath(dialogId))
      .set('Authorization', auth)
      .send({ text: 'Ещё одно', clientId: randomUUID() })
      .expect(201);

    expect(sent.body).toEqual({
      id: expect.any(String),
      role: 'USER',
      text: 'Ещё одно',
      createdAt: expect.any(String),
    });

    const history = await request(server())
      .get(messagesPath(dialogId))
      .set('Authorization', auth)
      .expect(200);

    expect(history.body.map((message: { text: string }) => message.text)).toEqual(
      ['Сделаем\n три   сторис', 'Ещё одно'],
    );
    expect(history.body.map((message: { role: string }) => message.role)).toEqual(
      ['USER', 'USER'],
    );
  });

  it('на повторе с тем же clientId отвечает 200 и не создаёт дубль', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;

    const clientId = randomUUID();
    const first = await createDialog(token, 'Исходный текст', clientId);

    // Повтор с тем же `clientId` и другим текстом: сохраняется первый.
    const repeated = await request(server())
      .post(DIALOGS_PATH)
      .set('Authorization', auth)
      .send({ text: 'Другой текст', clientId })
      .expect(200);

    expect(repeated.body.dialog.id).toBe(first.body.dialog.id);
    expect(repeated.body.message.id).toBe(first.body.message.id);
    expect(repeated.body.message.text).toBe('Исходный текст');
    expect(repeated.body).not.toHaveProperty('replayed');

    const dialogs = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(dialogs.body).toHaveLength(1);

    const messageClientId = randomUUID();
    const sent = await request(server())
      .post(messagesPath(first.body.dialog.id as string))
      .set('Authorization', auth)
      .send({ text: 'Отправка', clientId: messageClientId })
      .expect(201);

    const resent = await request(server())
      .post(messagesPath(first.body.dialog.id as string))
      .set('Authorization', auth)
      .send({ text: 'Повтор с другим текстом', clientId: messageClientId })
      .expect(200);

    expect(resent.body.id).toBe(sent.body.id);
    expect(resent.body.text).toBe('Отправка');

    const history = await request(server())
      .get(messagesPath(first.body.dialog.id as string))
      .set('Authorization', auth)
      .expect(200);
    expect(history.body).toHaveLength(2);
  });

  it('создаёт один диалог при параллельных запросах с одним clientId', async () => {
    const token = await registerAndLogin();
    const clientId = randomUUID();

    // Проверка перед вставкой гонку не ловит: дубли должен отсечь уникальный
    // индекс, а повтор — вернуть уже сохранённые записи со статусом 200.
    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(server())
          .post(DIALOGS_PATH)
          .set('Authorization', `Bearer ${token}`)
          .send({ text: 'Параллельный текст', clientId }),
      ),
    );

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);
    expect(statuses).toEqual([200, 200, 200, 200, 201]);
    expect(new Set(responses.map((response) => response.body.dialog.id)).size).toBe(1);

    const dialogs = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(dialogs.body).toHaveLength(1);
  });

  it('отклоняет некорректный ввод и ничего не записывает', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;

    const invalidDialogBodies = [
      { text: '   \n ', clientId: randomUUID() },
      { clientId: randomUUID() },
      { text: 'а'.repeat(2001), clientId: randomUUID() },
      { text: 123, clientId: randomUUID() },
      { text: 'Текст без clientId' },
      { text: 'Текст', clientId: 'not-a-uuid' },
    ];

    for (const body of invalidDialogBodies) {
      const response = await request(server())
        .post(DIALOGS_PATH)
        .set('Authorization', auth)
        .send(body)
        .expect(400);

      expect(response.body.message).toEqual(expect.any(Array));
    }

    const emptyText = await request(server())
      .post(DIALOGS_PATH)
      .set('Authorization', auth)
      .send({ text: '   ', clientId: randomUUID() })
      .expect(400);
    expect(emptyText.body.message).toContain(
      'Текст сообщения не должен быть пустым!',
    );

    const dialogs = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(dialogs.body).toEqual([]);

    // Та же проверка для сообщения в существующем диалоге.
    const created = await createDialog(token);
    const dialogId = created.body.dialog.id as string;

    for (const body of [
      { text: '', clientId: randomUUID() },
      { text: 'Текст', clientId: 'not-a-uuid' },
      { text: 'Текст' },
    ]) {
      await request(server())
        .post(messagesPath(dialogId))
        .set('Authorization', auth)
        .send(body)
        .expect(400);
    }

    const history = await request(server())
      .get(messagesPath(dialogId))
      .set('Authorization', auth)
      .expect(200);
    expect(history.body).toHaveLength(1);
  });

  it('игнорирует лишние поля тела благодаря whitelist', async () => {
    const token = await registerAndLogin();

    const created = await request(server())
      .post(DIALOGS_PATH)
      .set('Authorization', `Bearer ${token}`)
      .send({
        text: 'Текст',
        clientId: randomUUID(),
        userId: 'чужой-владелец',
        role: 'ASSISTANT',
      })
      .expect(201);

    expect(created.body.dialog).not.toHaveProperty('userId');
    expect(created.body.message.role).toBe('USER');
  });

  it('изолирует диалоги двух пользователей', async () => {
    const ownerToken = await registerAndLogin();
    const strangerToken = await registerAndLogin();

    const created = await createDialog(ownerToken, 'Мой диалог');
    const dialogId = created.body.dialog.id as string;

    const strangerDialogs = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', `Bearer ${strangerToken}`)
      .expect(200);
    expect(strangerDialogs.body).toEqual([]);

    await request(server())
      .get(messagesPath(dialogId))
      .set('Authorization', `Bearer ${strangerToken}`)
      .expect(404);

    await request(server())
      .post(messagesPath(dialogId))
      .set('Authorization', `Bearer ${strangerToken}`)
      .send({ text: 'Чужое сообщение', clientId: randomUUID() })
      .expect(404);

    // Чужой запрос ничего не добавил владельцу.
    const ownerHistory = await request(server())
      .get(messagesPath(dialogId))
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(ownerHistory.body).toHaveLength(1);
  });

  it('отвечает одинаковым 404 на чужой, отсутствующий и битый id', async () => {
    const ownerToken = await registerAndLogin();
    const strangerToken = await registerAndLogin();

    const created = await createDialog(ownerToken);
    const dialogId = created.body.dialog.id as string;

    const responses = await Promise.all([
      request(server())
        .get(messagesPath(dialogId))
        .set('Authorization', `Bearer ${strangerToken}`)
        .expect(404),
      request(server())
        .get(messagesPath(randomUUID()))
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(404),
      request(server())
        .get(messagesPath('not-a-uuid'))
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(404),
      request(server())
        .post(messagesPath('not-a-uuid'))
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ text: 'Текст', clientId: randomUUID() })
        .expect(404),
      request(server())
        .get(messagesPath(randomUUID()))
        .set('Authorization', `Bearer ${strangerToken}`)
        .expect(404),
    ]);

    // Битый и чужой id неотличимы от отсутствующего — и по статусу, и по телу.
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

    const first = await createDialog(token, 'Первый диалог');
    await delay(10);
    const second = await createDialog(token, 'Второй диалог');
    await delay(10);

    await request(server())
      .post(messagesPath(first.body.dialog.id as string))
      .set('Authorization', auth)
      .send({ text: 'Продолжение', clientId: randomUUID() })
      .expect(201);

    const dialogs = await request(server())
      .get(DIALOGS_PATH)
      .set('Authorization', auth)
      .expect(200);

    expect(
      dialogs.body.map((dialog: { id: string }) => dialog.id),
    ).toEqual([first.body.dialog.id, second.body.dialog.id]);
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
      .send({ text: 'Текст', clientId: randomUUID() })
      .expect(403);

    const created = await agent
      .post(DIALOGS_PATH)
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Protection', '1')
      .send({ text: 'Из браузера', clientId: randomUUID() })
      .expect(201);

    await agent
      .post(messagesPath(created.body.dialog.id as string))
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Protection', '1')
      .send({ text: 'Второе из браузера', clientId: randomUUID() })
      .expect(201);

    const history = await agent
      .get(messagesPath(created.body.dialog.id as string))
      .expect(200);
    expect(history.body).toHaveLength(2);
  });
});

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
