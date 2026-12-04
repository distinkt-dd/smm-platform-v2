import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import EmbeddedPostgres from 'embedded-postgres';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { EnvConfig } from '../src/common/configurations/env/env.service.js';
import { corsOptions } from '../src/common/configurations/env/cors.js';
import { findFreePort } from './support/free-port.js';

/**
 * API постов (задача #47).
 *
 * Приложение поднимается целиком: HTTP-маршруты, `JwtAuthGuard`,
 * `ValidationPipe`, сервис, репозиторий и настоящий PostgreSQL с миграциями.
 * Проверяются статусы и тела ответов, валидация, повтор создания по
 * `clientId`, порядок списка, одобрение, запрет правки одобренного поста и
 * одинаковый `404` для чужого, отсутствующего и не-UUID `id`.
 */

const POSTGRES_USER = 'postgres';
const POSTGRES_PASSWORD = 'password';
const JWT_SECRET = 'test-secret';

const POSTS_PATH = '/me/posts';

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

const POST_BODY = { text: 'Новый пост про уход' };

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

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('API постов (e2e)', () => {
  let app: INestApplication;
  let postgres: EmbeddedPostgres;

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

  /** Создаёт пост от имени пользователя с указанным токеном. */
  async function createPost(
    token: string,
    body: Record<string, unknown> = POST_BODY,
  ) {
    return await request(server())
      .post(POSTS_PATH)
      .set('Authorization', `Bearer ${token}`)
      .send({ clientId: randomUUID(), ...body })
      .expect(201);
  }

  it('не открывает маршруты без сессии', async () => {
    await request(server()).get(POSTS_PATH).expect(401);
    await request(server())
      .post(POSTS_PATH)
      .send({ clientId: randomUUID(), ...POST_BODY })
      .expect(401);
    await request(server())
      .get(`${POSTS_PATH}/${randomUUID()}`)
      .expect(401);
    await request(server())
      .patch(`${POSTS_PATH}/${randomUUID()}`)
      .send({ text: 'Новый' })
      .expect(401);
    await request(server())
      .post(`${POSTS_PATH}/${randomUUID()}/approve`)
      .expect(401);
  });

  it('создаёт, читает и перечисляет пост', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;

    const empty = await request(server())
      .get(POSTS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(empty.body).toEqual([]);

    const created = await request(server())
      .post(POSTS_PATH)
      .set('Authorization', auth)
      .send({ clientId: randomUUID(), text: '  Новый пост  ' })
      .expect(201);

    expect(created.body).toEqual({
      id: expect.any(String),
      text: 'Новый пост',
      status: 'DRAFT',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    // `clientId` и владелец — внутренние поля и наружу не отдаются.
    expect(created.body).not.toHaveProperty('clientId');
    expect(created.body).not.toHaveProperty('userId');

    const read = await request(server())
      .get(`${POSTS_PATH}/${created.body.id}`)
      .set('Authorization', auth)
      .expect(200);
    expect(read.body).toEqual(created.body);

    const list = await request(server())
      .get(POSTS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(list.body).toEqual([created.body]);
  });

  it('повтор с тем же `clientId` возвращает сохранённый пост и не создаёт дубль', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;
    const clientId = randomUUID();

    const first = await request(server())
      .post(POSTS_PATH)
      .set('Authorization', auth)
      .send({ clientId, text: 'Первый текст' })
      .expect(201);

    const second = await request(server())
      .post(POSTS_PATH)
      .set('Authorization', auth)
      .send({ clientId, text: 'Второй текст' })
      .expect(200);

    expect(second.body).toEqual(first.body);
    expect(second.body.text).toBe('Первый текст');

    const list = await request(server())
      .get(POSTS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(list.body).toHaveLength(1);
  });

  it('отклоняет невалидное тело: текст, `clientId` и пустое изменение', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;

    const invalidBodies: Record<string, unknown>[] = [
      { clientId: randomUUID() },
      { clientId: randomUUID(), text: '' },
      { clientId: randomUUID(), text: '   ' },
      { clientId: randomUUID(), text: 'а'.repeat(2001) },
      { clientId: 'не-uuid', text: POST_BODY.text },
      { text: POST_BODY.text },
    ];

    for (const body of invalidBodies) {
      const response = await request(server())
        .post(POSTS_PATH)
        .set('Authorization', auth)
        .send(body)
        .expect(400);
      expect(response.body.message).toEqual(expect.any(Array));
    }

    const created = await createPost(token);

    for (const body of [{}, { text: '' }, { text: null }, { text: 'а'.repeat(2001) }]) {
      await request(server())
        .patch(`${POSTS_PATH}/${created.body.id}`)
        .set('Authorization', auth)
        .send(body)
        .expect(400);
    }
  });

  it('правит черновик, одобряет его и после одобрения не даёт изменить', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;
    const created = await createPost(token);

    const updated = await request(server())
      .patch(`${POSTS_PATH}/${created.body.id}`)
      .set('Authorization', auth)
      .send({ text: '  Исправленный текст  ' })
      .expect(200);
    expect(updated.body).toMatchObject({
      id: created.body.id,
      text: 'Исправленный текст',
      status: 'DRAFT',
    });

    const approved = await request(server())
      .post(`${POSTS_PATH}/${created.body.id}/approve`)
      .set('Authorization', auth)
      .expect(200);
    expect(approved.body).toMatchObject({
      id: created.body.id,
      status: 'APPROVED',
      text: 'Исправленный текст',
    });

    // Повторное одобрение идемпотентно и не двигает `updatedAt`.
    const again = await request(server())
      .post(`${POSTS_PATH}/${created.body.id}/approve`)
      .set('Authorization', auth)
      .expect(200);
    expect(again.body).toEqual(approved.body);

    const conflict = await request(server())
      .patch(`${POSTS_PATH}/${created.body.id}`)
      .set('Authorization', auth)
      .send({ text: 'Ещё правка' })
      .expect(409);
    expect(conflict.body.message).toBe('Одобренный пост нельзя изменить!');

    const list = await request(server())
      .get(POSTS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(list.body).toEqual([approved.body]);
  });

  it('изолирует пользователей и не различает чужой, отсутствующий и битый `id`', async () => {
    const tokenA = await registerAndLogin();
    const tokenB = await registerAndLogin();
    const authA = `Bearer ${tokenA}`;
    const authB = `Bearer ${tokenB}`;
    const postA = await createPost(tokenA);

    const listB = await request(server())
      .get(POSTS_PATH)
      .set('Authorization', authB)
      .expect(200);
    expect(listB.body).toEqual([]);

    const foreign = `${POSTS_PATH}/${postA.body.id}`;
    for (const response of [
      await request(server()).get(foreign).set('Authorization', authB).expect(404),
      await request(server())
        .patch(foreign)
        .set('Authorization', authB)
        .send({ text: 'Чужое' })
        .expect(404),
      await request(server())
        .post(`${foreign}/approve`)
        .set('Authorization', authB)
        .expect(404),
    ]) {
      expect(response.body.message).toBe('Пост не найден!');
    }

    // Отсутствующий и битый `id` дают тот же `404` с тем же текстом.
    for (const id of [randomUUID(), 'not-a-uuid']) {
      const path = `${POSTS_PATH}/${id}`;
      await request(server()).get(path).set('Authorization', authA).expect(404);
      await request(server())
        .patch(path)
        .set('Authorization', authA)
        .send({ text: 'Правка' })
        .expect(404);
      await request(server())
        .post(`${path}/approve`)
        .set('Authorization', authA)
        .expect(404);
    }

    // Владелец видит свой пост; чужой остался в статусе черновика.
    const own = await request(server())
      .get(foreign)
      .set('Authorization', authA)
      .expect(200);
    expect(own.body).toEqual(postA.body);
  });

  it('ставит последний изменённый пост первым в списке', async () => {
    const token = await registerAndLogin();
    const auth = `Bearer ${token}`;

    const first = await createPost(token, { text: 'Первый пост' });
    await delay(10);
    const second = await createPost(token, { text: 'Второй пост' });

    const initial = await request(server())
      .get(POSTS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(initial.body.map((post: { id: string }) => post.id)).toEqual([
      second.body.id,
      first.body.id,
    ]);

    await delay(10);
    await request(server())
      .patch(`${POSTS_PATH}/${first.body.id}`)
      .set('Authorization', auth)
      .send({ text: 'Первый пост после правки' })
      .expect(200);

    const afterUpdate = await request(server())
      .get(POSTS_PATH)
      .set('Authorization', auth)
      .expect(200);
    expect(afterUpdate.body.map((post: { id: string }) => post.id)).toEqual([
      first.body.id,
      second.body.id,
    ]);
  });
});
