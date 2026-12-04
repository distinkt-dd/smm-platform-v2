import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import EmbeddedPostgres from 'embedded-postgres';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { EnvConfig } from '../src/common/configurations/env/env.service.js';
import { PrismaService } from '../src/modules/prisma/prisma.service.js';
import { findFreePort } from './support/free-port.js';

import { ScheduledPublicationService } from '../src/modules/social/scheduled-publication.service.js';
import { TelegramProvider } from '../src/modules/social/telegram.provider.js';

import { TelegramService } from '../src/modules/social/telegram.service.js';

const backend = fileURLToPath(new URL('..', import.meta.url));
const path = '/social/vk';
const origin = 'https://smm.local.test';

function cookie(headers: Record<string, unknown>, name: string) {
  const value = (headers['set-cookie'] as string[]).find((item) =>
    item.startsWith(`${name}=`),
  );
  if (!value) throw new Error(`Missing ${name} cookie`);
  return value.split(';')[0];
}

describe('Социальные сети (e2e)', () => {
  let app: INestApplication;
  let postgres: EmbeddedPostgres;
  let databaseUrl: string;
  let uploadDir: string;

  async function startApp() {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EnvConfig)
      .useValue({ databaseUrl, uploadDir, jwtSecret: 'social-e2e-test-secret' })
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
  }

  beforeAll(async () => {
    vi.stubEnv('VK_CLIENT_ID', '12345678');
    vi.stubEnv('VK_REDIRECT_URI', `${origin}/profile`);
    vi.stubEnv('SOCIAL_ENCRYPTION_KEY', randomBytes(32).toString('base64'));
    const port = await findFreePort();
    const testDir = join(backend, '.tmp', 'pg-e2e', randomUUID());
    const databaseDir = join(testDir, 'postgres');
    uploadDir = join(testDir, 'uploads');
    databaseUrl = `postgresql://postgres:password@127.0.0.1:${port}/postgres?schema=public`;
    await mkdir(dirname(databaseDir), { recursive: true });
    postgres = new EmbeddedPostgres({
      databaseDir,
      port,
      user: 'postgres',
      password: 'password',
      persistent: false,
      initdbFlags: ['--encoding=UTF8', '--locale=C'],
      onLog: () => {},
    });
    await postgres.initialise();
    await postgres.start();
    execFileSync(
      process.execPath,
      [
        join(backend, 'node_modules/prisma/build/index.js'),
        'migrate',
        'deploy',
      ],
      {
        cwd: backend,
        env: { ...process.env, DATABASE_URL: databaseUrl },
      },
    );
    await startApp();
  }, 180_000);

  afterAll(async () => {
    await app?.close();
    await postgres?.stop();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('планирует отправку, изолирует календарь и восстанавливает обработку без дублей', async () => {
    const client = request(app.getHttpServer());
    const db = app.get(PrismaService);
    const worker = app.get(ScheduledPublicationService);
    const telegram = app.get(TelegramProvider);
    const chatId = '-1001234567890';
    const destination = vi.spyOn(telegram, 'destination').mockResolvedValue({
      chatId,
      title: 'Тестовый канал',
      kind: 'channel',
    });
    const send = vi
      .spyOn(telegram, 'call')
      .mockResolvedValue({ message_id: 7 });

    async function register(email: string) {
      const credentials = { email, password: 'Password123' };
      const registration = await client
        .post('/auth/register')
        .send(credentials)
        .expect(201);
      const session = await client
        .post('/auth/login')
        .send(credentials)
        .expect(200);
      return {
        id: registration.body.id as string,
        session: cookie(session.headers, 'access_token'),
      };
    }

    try {
      const owner = await register('calendar-owner@example.test');
      const other = await register('calendar-other@example.test');
      await db.telegramConnection.create({
        data: {
          userId: owner.id,
          chatId,
          telegramUserId: '123',
          title: 'Тестовый канал',
          kind: 'channel',
        },
      });
      const endpoint = '/social/telegram/scheduled';
      const scheduledAt = new Date(Date.now() + 60_000);
      const payload = {
        id: randomUUID(),
        chatId,
        text: 'Текст по расписанию',
        scheduledAt: scheduledAt.toISOString(),
      };
      const schedule = (body: typeof payload) =>
        client
          .post(endpoint)
          .set('Cookie', owner.session)
          .set('Origin', origin)
          .set('X-CSRF-Protection', '1')
          .send(body);
      const cancel = (session: string, id: string) =>
        client
          .delete(`${endpoint}/${id}`)
          .set('Cookie', session)
          .set('Origin', origin)
          .set('X-CSRF-Protection', '1');
      const list = (session: string) =>
        client
          .get(endpoint)
          .set('Cookie', session)
          .query({
            from: new Date(scheduledAt.getTime() - 3_600_000).toISOString(),
            to: new Date(scheduledAt.getTime() + 3_600_000).toISOString(),
          });

      await client.get(endpoint).expect(401);
      await schedule({
        ...payload,
        scheduledAt: new Date(0).toISOString(),
      }).expect(400);
      await schedule({ ...payload, chatId: '-123' }).expect(409);
      const created = await schedule(payload).expect(201);
      expect(created.body).toMatchObject({
        id: payload.id,
        status: 'SCHEDULED',
        destination: 'Тестовый канал',
      });
      await schedule(payload).expect(201, created.body);
      await list(other.session).expect(200, []);
      await list(owner.session).expect(200, [created.body]);
      await cancel(other.session, payload.id).expect(409);
      const cancelled = { ...payload, id: randomUUID() };
      await schedule(cancelled).expect(201);
      await cancel(owner.session, cancelled.id).expect(200, {
        status: 'CANCELLED',
      });

      await worker.publishDue(new Date(scheduledAt.getTime() - 1));
      expect(send).not.toHaveBeenCalled();
      const secondWorker = new ScheduledPublicationService(
        db,
        app.get(TelegramService),
      );
      await Promise.all([
        worker.publishDue(scheduledAt),
        secondWorker.publishDue(scheduledAt),
      ]);
      expect(send).toHaveBeenCalledExactlyOnceWith('sendMessage', {
        chat_id: chatId,
        text: payload.text,
      });
      await cancel(owner.session, payload.id).expect(409);

      // Simulate exit after recording Telegram's response but before updating the schedule.
      await db.scheduledPublication.update({
        where: { id: payload.id },
        data: { status: 'SENDING', claimedAt: new Date(0) },
      });
      await worker.publishDue(scheduledAt);
      expect(send).toHaveBeenCalledTimes(1);
      const result = await list(owner.session).expect(200);
      expect(result.body).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: payload.id, status: 'PUBLISHED' }),
          expect.objectContaining({ id: cancelled.id, status: 'CANCELLED' }),
        ]),
      );

      const timerJob = {
        ...payload,
        id: randomUUID(),
        text: 'Обработка фоновым таймером',
      };
      await schedule(timerJob).expect(201);
      await db.scheduledPublication.update({
        where: { id: timerJob.id },
        data: { scheduledAt: new Date() },
      });
      await vi.waitFor(
        async () => {
          const job = await db.scheduledPublication.findUnique({
            where: { id: timerJob.id },
          });
          expect(job?.status).toBe('PUBLISHED');
        },
        { timeout: 12_000, interval: 100 },
      );
      expect(send).toHaveBeenCalledTimes(2);
    } finally {
      destination.mockRestore();
      send.mockRestore();
    }
  });

  it('проверяет сессию и браузер, подтверждает привязку отдельно и хранит токены зашифрованными', async () => {
    let expectedChallenge: string | null = null;
    let vkUserId = '101';
    const vk = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input, options) => {
        const params = options?.body as URLSearchParams;
        if (input === 'https://id.vk.ru/oauth2/auth') {
          if (params.get('grant_type') === 'authorization_code') {
            const verifier = params.get('code_verifier') ?? '';
            expect(
              createHash('sha256').update(verifier).digest('base64url'),
            ).toBe(expectedChallenge);
          }
          return Response.json({
            access_token: 'vk-access-test',
            refresh_token: 'vk-refresh-test',
            user_id: vkUserId,
            expires_in: 3600,
            state: params.get('state'),
            scope: 'vkid.personal_info',
          });
        }
        expect(input).toBe('https://id.vk.ru/oauth2/user_info');
        expect(params.get('access_token')).toBe('vk-access-test');
        return Response.json({
          user: { user_id: vkUserId, first_name: 'Тест', last_name: 'VK' },
        });
      });
    let client = request(app.getHttpServer());
    const credentials = {
      email: 'vk-e2e@example.test',
      password: 'Password123',
    };
    await client.post('/auth/register').send(credentials).expect(201);
    const login = async () =>
      cookie(
        (await client.post('/auth/login').send(credentials).expect(200))
          .headers,
        'access_token',
      );
    const write = (action: string, cookies: string, body = {}) =>
      client
        .post(`${path}/${action}`)
        .set('Origin', origin)
        .set('X-CSRF-Protection', '1')
        .set('Cookie', cookies)
        .send(body);
    const owner = await login();
    await client.post(`${path}/start`).set('Cookie', owner).expect(403);

    async function start() {
      const result = await write('start', owner).expect(200);
      const url = new URL(result.body.url as string);
      expect(url.origin).toBe('https://id.vk.ru');
      expect(url.searchParams.get('scope')).toBe('vkid.personal_info');
      expect(url.searchParams.get('redirect_uri')).toBe(`${origin}/profile`);
      expectedChallenge = url.searchParams.get('code_challenge');
      const binding = cookie(result.headers, 'vk_binding');
      return {
        binding,
        cookies: `${owner}; ${binding}`,
        callback: {
          state: url.searchParams.get('state'),
          code: 'provider-code',
          deviceId: 'device-1',
        },
      };
    }

    const first = await start();
    const anotherLogin = await login();
    expect(anotherLogin).not.toBe(owner);
    await write(
      'complete',
      `${anotherLogin}; ${first.binding}`,
      first.callback,
    ).expect(409);
    await write('complete', owner, first.callback).expect(409);
    expect(vk).not.toHaveBeenCalled();

    const staged = await write(
      'complete',
      first.cookies,
      first.callback,
    ).expect(200);
    expect(staged.body.connection).toBeNull();
    const id = staged.body.pending.id as string;
    await write('complete', first.cookies, first.callback).expect(409);
    await write('confirm', `${anotherLogin}; ${first.binding}`, { id }).expect(
      409,
    );
    await write('confirm', first.cookies, { id }).expect(200);

    await app.close();
    await startApp();
    client = request(app.getHttpServer());
    const read = await client.get(path).set('Cookie', owner).expect(200);
    expect(read.body).toMatchObject({
      pending: null,
      connection: { vkUserId: '101', status: 'CONNECTED' },
    });
    expect(read.text).not.toContain('vk-access-test');
    const stored = await app
      .get(PrismaService)
      .socialConnection.findFirstOrThrow();
    expect(stored.credentials).toBeTruthy();
    expect(stored.credentials).not.toContain('vk-refresh-test');
    await write('check', owner).expect(200);

    vkUserId = '202';
    const replacement = await start();
    const candidate = await write(
      'complete',
      replacement.cookies,
      replacement.callback,
    ).expect(200);
    expect(candidate.body).toMatchObject({
      connection: { vkUserId: '101' },
      pending: { vkUserId: '202' },
    });
    const cancelled = await write('cancel', replacement.cookies).expect(200);
    expect(cancelled.body).toMatchObject({
      connection: { vkUserId: '101' },
      pending: null,
    });
    const disconnected = await write('disconnect', owner).expect(200);
    expect(disconnected.body.connection).toBeNull();
    expect(
      (await app.get(PrismaService).socialConnection.findFirstOrThrow())
        .credentials,
    ).toBeNull();
  });
});
