import EmbeddedPostgres from 'embedded-postgres';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EnvConfig } from '../src/common/configurations/env/env.service.js';
import { ChatRepository } from '../src/modules/chat/repositories/chat.repository.js';
import { ChatService } from '../src/modules/chat/chat.service.js';
import { PrismaService } from '../src/modules/prisma/prisma.service.js';
import { findFreePort } from './support/free-port.js';

/**
 * Хранение диалогов и сообщений (issue #38).
 *
 * Тест поднимает настоящий PostgreSQL, применяет миграции из
 * `prisma/migrations` и проверяет то, что не видно юнит-тестам: запись,
 * чтение после «перезагрузки», порядок истории и каскадное удаление.
 * HTTP-маршруты появятся в задаче #39, поэтому запросов здесь нет.
 */

const POSTGRES_USER = 'postgres';
const POSTGRES_PASSWORD = 'password';

const BACKEND_ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');

const DATABASE_DIR = join(
  fileURLToPath(new URL('.', import.meta.url)),
  '..',
  '.tmp',
  'pg-e2e',
  randomUUID(),
);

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

function createPrisma(databaseUrl: string): PrismaService {
  return new PrismaService({ databaseUrl } as unknown as EnvConfig);
}

function createChatService(prisma: PrismaService): ChatService {
  return new ChatService(new ChatRepository(prisma));
}

describe('Хранение текстовых диалогов (e2e)', () => {
  let databaseUrl: string;
  let postgres: EmbeddedPostgres;
  let prisma: PrismaService;
  let service: ChatService;

  beforeAll(async () => {
    await mkdir(dirname(DATABASE_DIR), { recursive: true });

    const postgresPort = await findFreePort();
    databaseUrl = `postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@127.0.0.1:${postgresPort}/postgres?schema=public`;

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

    prisma = createPrisma(databaseUrl);
    service = createChatService(prisma);
  }, 180_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.onModuleDestroy();
    }
    if (postgres) {
      await postgres.stop();
    }
  }, 60_000);

  /** Пользователь без профиля: диалог должен работать и без него. */
  async function createUser(prefix: string): Promise<string> {
    const user = await prisma.user.create({
      data: {
        email: `${prefix}-${randomUUID()}@example.com`,
        password: 'hash',
      },
      select: { id: true },
    });

    return user.id;
  }

  it('сохраняет диалог с первым сообщением и читает его после перезагрузки', async () => {
    const userId = await createUser('dialog');

    const created = await service.createDialog(userId, {
      text: '  Сделаем три сторис  ',
      clientId: randomUUID(),
    });

    expect(created.replayed).toBe(false);
    expect(created.dialog.title).toBe('Сделаем три сторис');
    expect(created.message).toMatchObject({
      role: 'USER',
      text: 'Сделаем три сторис',
    });
    expect(created.message.createdAt).toBeInstanceOf(Date);

    // Отдельный клиент — это «повторное открытие»: данных в памяти нет.
    const reader = createPrisma(databaseUrl);

    try {
      await expect(
        createChatService(reader).listMessages(userId, created.dialog.id),
      ).resolves.toEqual([created.message]);
    } finally {
      await reader.onModuleDestroy();
    }
  });

  it('читает историю по возрастанию времени создания', async () => {
    const userId = await createUser('order');

    const created = await service.createDialog(userId, {
      text: 'Первое сообщение',
      clientId: randomUUID(),
    });

    const base = created.message.createdAt.getTime();
    const messages = [
      { text: 'второе', createdAt: new Date(base + 1000) },
      { text: 'третье', createdAt: new Date(base + 2000) },
      { text: 'первое', createdAt: new Date(base + 3000) },
    ];

    // Вставляем в базу не по порядку: сортировать должен запрос.
    for (const message of messages) {
      await prisma.message.create({
        data: {
          dialogId: created.dialog.id,
          role: 'USER',
          text: message.text,
          clientId: randomUUID(),
          createdAt: message.createdAt,
        },
      });
    }

    const history = await service.listMessages(userId, created.dialog.id);

    expect(history.map((message) => message.text)).toEqual([
      'Первое сообщение',
      'второе',
      'третье',
      'первое',
    ]);
  });

  it('добавляет сообщение и поднимает диалог в списке', async () => {
    const userId = await createUser('activity');

    const first = await service.createDialog(userId, {
      text: 'Первый диалог',
      clientId: randomUUID(),
    });

    await delay(10);

    const second = await service.createDialog(userId, {
      text: 'Второй диалог',
      clientId: randomUUID(),
    });

    await delay(10);

    await service.addMessage(userId, first.dialog.id, {
      text: 'Продолжение',
      clientId: randomUUID(),
    });

    const dialogs = await service.listDialogs(userId);

    expect(dialogs.map((dialog) => dialog.id)).toEqual([
      first.dialog.id,
      second.dialog.id,
    ]);
    expect(dialogs[0].updatedAt.getTime()).toBeGreaterThan(
      dialogs[1].updatedAt.getTime(),
    );

    const history = await service.listMessages(userId, first.dialog.id);
    expect(history.map((message) => message.text)).toEqual([
      'Первый диалог',
      'Продолжение',
    ]);
  });

  it('не создаёт дубль при повторе с тем же clientId', async () => {
    const userId = await createUser('replay');
    const createClientId = randomUUID();

    const created = await service.createDialog(userId, {
      text: 'Исходный текст',
      clientId: createClientId,
    });

    const repeated = await service.createDialog(userId, {
      text: 'Другой текст',
      clientId: createClientId,
    });

    expect(repeated.dialog.id).toBe(created.dialog.id);
    expect(repeated.message.id).toBe(created.message.id);
    expect(repeated.replayed).toBe(true);
    await expect(
      prisma.dialog.count({ where: { userId } }),
    ).resolves.toBe(1);

    const messageClientId = randomUUID();

    const sent = await service.addMessage(userId, created.dialog.id, {
      text: 'Повтор отправки',
      clientId: messageClientId,
    });

    const resent = await service.addMessage(userId, created.dialog.id, {
      text: 'Повтор отправки',
      clientId: messageClientId,
    });

    expect(resent.message.id).toBe(sent.message.id);
    expect(sent.replayed).toBe(false);
    expect(resent.replayed).toBe(true);
    await expect(
      prisma.message.count({ where: { dialogId: created.dialog.id } }),
    ).resolves.toBe(2);
  });

  it('не даёт одному пользователю читать и дополнять чужой диалог', async () => {
    const ownerId = await createUser('owner');
    const strangerId = await createUser('stranger');

    const own = await service.createDialog(ownerId, {
      text: 'Мой диалог',
      clientId: randomUUID(),
    });

    const stranger = createChatService(prisma);

    await expect(
      stranger.listMessages(strangerId, own.dialog.id),
    ).rejects.toMatchObject({ status: 404, message: 'Диалог не найден!' });

    await expect(
      stranger.addMessage(strangerId, own.dialog.id, {
        text: 'Чужое сообщение',
        clientId: randomUUID(),
      }),
    ).rejects.toMatchObject({ status: 404, message: 'Диалог не найден!' });

    await expect(stranger.listDialogs(strangerId)).resolves.toEqual([]);
    await expect(
      prisma.message.count({ where: { dialogId: own.dialog.id } }),
    ).resolves.toBe(1);
  });

  it('удаляет диалоги и сообщения вместе с пользователем', async () => {
    const userId = await createUser('cascade');

    const created = await service.createDialog(userId, {
      text: 'Диалог под удаление',
      clientId: randomUUID(),
    });

    await prisma.user.delete({ where: { id: userId } });

    await expect(
      prisma.dialog.count({ where: { id: created.dialog.id } }),
    ).resolves.toBe(0);
    await expect(
      prisma.message.count({ where: { dialogId: created.dialog.id } }),
    ).resolves.toBe(0);
  });

  it('отвечает 404 на отсутствующий диалог', async () => {
    const userId = await createUser('missing');

    await expect(
      service.listMessages(userId, randomUUID()),
    ).rejects.toMatchObject({ status: 404, message: 'Диалог не найден!' });
  });
});

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
