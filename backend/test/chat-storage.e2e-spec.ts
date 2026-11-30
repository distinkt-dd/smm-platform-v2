import EmbeddedPostgres from 'embedded-postgres';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EnvConfig } from '../src/common/configurations/env/env.service.js';
import { AttachmentsService } from '../src/modules/chat/attachments.service.js';
import { ChatService } from '../src/modules/chat/chat.service.js';
import { ChatRepository } from '../src/modules/chat/repositories/chat.repository.js';
import { PrismaService } from '../src/modules/prisma/prisma.service.js';
import { StorageService } from '../src/modules/storage/storage.service.js';
import { findFreePort } from './support/free-port.js';

/**
 * Хранение диалогов, сообщений и вложений (задача #41).
 *
 * Тест поднимает настоящий PostgreSQL, применяет миграции из
 * `prisma/migrations` и пишет файлы в отдельный каталог. Проверяется то, что
 * не видно юнит-тестам: поля диалога после «перезагрузки», порядок, лимиты по
 * реальным счётчикам, файлы на диске, повтор `clientId`, каскад и удаление
 * файлов вместе с диалогом.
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

const UPLOAD_DIR = join(
  fileURLToPath(new URL('.', import.meta.url)),
  '..',
  '.tmp',
  'uploads-storage',
  randomUUID(),
);

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

const DIALOG_BODY = {
  title: 'Сторис про уход',
  description: 'Мягкий тон',
  workType: 'STORIES' as const,
};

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
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: 'pipe',
    },
  );
}

function createPrisma(databaseUrl: string): PrismaService {
  return new PrismaService({ databaseUrl } as unknown as EnvConfig);
}

function createServices(prisma: PrismaService, storage: StorageService) {
  const attachments = new AttachmentsService(storage);
  const chat = new ChatService(new ChatRepository(prisma), attachments);

  return { chat, attachments };
}

/** Относительные пути всех файлов каталога вложений. */
async function listFiles(directory: string, prefix = ''): Promise<string[]> {
  let entries;

  try {
    entries = await readdir(join(directory, prefix), { withFileTypes: true });
  } catch {
    return [];
  }

  const files: string[] = [];

  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      files.push(...(await listFiles(directory, relative)));
    } else {
      files.push(relative);
    }
  }

  return files;
}

describe('Хранение диалогов и вложений (e2e)', () => {
  let databaseUrl: string;
  let postgres: EmbeddedPostgres;
  let prisma: PrismaService;
  let storage: StorageService;
  let chat: ChatService;

  beforeAll(async () => {
    await mkdir(dirname(DATABASE_DIR), { recursive: true });
    await mkdir(UPLOAD_DIR, { recursive: true });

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
    storage = new StorageService({ uploadDir: UPLOAD_DIR } as EnvConfig);
    await storage.onModuleInit();
    ({ chat } = createServices(prisma, storage));
  }, 180_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.onModuleDestroy();
    }
    if (postgres) {
      await postgres.stop();
    }
    await rm(UPLOAD_DIR, { recursive: true, force: true });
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

  it('сохраняет поля диалога и читает их после перезагрузки', async () => {
    const userId = await createUser('dialog');

    const created = await chat.createDialog(userId, { ...DIALOG_BODY });

    expect(created).toMatchObject({
      title: 'Сторис про уход',
      description: 'Мягкий тон',
      workType: 'STORIES',
    });
    expect(created.createdAt).toBeInstanceOf(Date);

    // Отдельный клиент — это «повторное открытие»: данных в памяти нет.
    const reader = createPrisma(databaseUrl);

    try {
      const reopened = createServices(reader, storage).chat;
      await expect(reopened.listDialogs(userId)).resolves.toEqual([created]);
    } finally {
      await reader.onModuleDestroy();
    }
  });

  it('изменяет и очищает поля диалога', async () => {
    const userId = await createUser('update');
    const created = await chat.createDialog(userId, { ...DIALOG_BODY });

    const updated = await chat.updateDialog(userId, created.id, {
      title: 'Рилс про уход',
      description: '   ',
      workType: 'REELS',
    });

    expect(updated).toMatchObject({
      title: 'Рилс про уход',
      description: null,
      workType: 'REELS',
    });
    expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(
      created.updatedAt.getTime(),
    );
  });

  it('поднимает диалог в списке после сообщения', async () => {
    const userId = await createUser('activity');
    const first = await chat.createDialog(userId, { ...DIALOG_BODY, title: 'Первый' });
    await delay(10);
    const second = await chat.createDialog(userId, { ...DIALOG_BODY, title: 'Второй' });
    await delay(10);

    await chat.sendMessage(
      userId,
      first.id,
      { text: 'Продолжение', clientId: randomUUID() },
      { files: [] },
    );

    const dialogs = await chat.listDialogs(userId);

    expect(dialogs.map((dialog) => dialog.id)).toEqual([first.id, second.id]);
  });

  it('пишет сообщение с фото и файлом на диск и читает историю', async () => {
    const userId = await createUser('attachments');
    const created = await chat.createDialog(userId, { ...DIALOG_BODY });

    const result = await chat.sendMessage(
      userId,
      created.id,
      { text: 'Референс', clientId: randomUUID() },
      {
        photo: {
          buffer: PNG,
          fileName: 'Снимок экрана.png',
          mimeType: 'image/png',
          size: PNG.length,
        },
        files: [
          {
            buffer: PNG,
            fileName: 'brief.pdf',
            mimeType: 'application/pdf',
            size: PNG.length,
          },
        ],
      },
    );

    expect(result.message.attachments).toHaveLength(2);
    expect(result.message.attachments.map((item) => item.kind)).toEqual([
      'PHOTO',
      'FILE',
    ]);
    expect(result.message.attachments[0].url).toMatch(/^\/me\/attachments\//);

    const files = (await listFiles(UPLOAD_DIR)).filter((file) =>
      file.startsWith(`${userId}/${created.id}/`),
    );
    expect(files).toHaveLength(2);

    // Файлы лежат под ключом владельца и диалога.
    const history = await chat.listMessages(userId, created.id);
    expect(history).toHaveLength(1);
    expect(history[0].attachments).toEqual(result.message.attachments);

    const attachment = await prisma.attachment.findFirstOrThrow({
      where: { id: result.message.attachments[0].id },
      select: { storageKey: true },
    });
    expect(attachment.storageKey.startsWith(`${userId}/${created.id}/`)).toBe(
      true,
    );
  });

  it('при повторе clientId не пишет второй файл', async () => {
    const userId = await createUser('replay');
    const created = await chat.createDialog(userId, { ...DIALOG_BODY });
    const clientId = randomUUID();
    const photo = {
      buffer: PNG,
      fileName: 'reference.png',
      mimeType: 'image/png',
      size: PNG.length,
    };

    await chat.sendMessage(
      userId,
      created.id,
      { clientId },
      { photo, files: [] },
    );
    const prefix = `${userId}/${created.id}/`;
    const filesAfterFirst = (await listFiles(UPLOAD_DIR)).filter((file) =>
      file.startsWith(prefix),
    ).length;

    const replayed = await chat.sendMessage(
      userId,
      created.id,
      { clientId },
      { photo: { ...photo, fileName: 'another.png' }, files: [] },
    );

    expect(replayed.replayed).toBe(true);
    const filesAfterReplay = (await listFiles(UPLOAD_DIR)).filter((file) =>
      file.startsWith(prefix),
    ).length;
    expect(filesAfterReplay).toBe(filesAfterFirst);
    await expect(
      prisma.message.count({ where: { dialogId: created.id } }),
    ).resolves.toBe(1);
  });

  it('отказывает сверх лимитов диалога', async () => {
    const userId = await createUser('limits');
    const created = await chat.createDialog(userId, { ...DIALOG_BODY });
    const photo = {
      buffer: PNG,
      fileName: 'reference.png',
      mimeType: 'image/png',
      size: PNG.length,
    };

    for (let index = 0; index < 10; index += 1) {
      await chat.sendMessage(
        userId,
        created.id,
        { clientId: randomUUID() },
        { photo, files: [] },
      );
    }

    await expect(
      chat.sendMessage(
        userId,
        created.id,
        { clientId: randomUUID() },
        { photo, files: [] },
      ),
    ).rejects.toMatchObject({
      status: 400,
      message: 'В диалоге уже 10 фото-референсов — больше прикрепить нельзя!',
    });

    const file = {
      buffer: PNG,
      fileName: 'brief.pdf',
      mimeType: 'application/pdf',
      size: PNG.length,
    };

    for (let index = 0; index < 3; index += 1) {
      await chat.sendMessage(
        userId,
        created.id,
        { clientId: randomUUID() },
        { files: [file] },
      );
    }

    await expect(
      chat.sendMessage(
        userId,
        created.id,
        { clientId: randomUUID() },
        { files: [file] },
      ),
    ).rejects.toMatchObject({
      status: 400,
      message: 'В диалоге уже 3 файла — больше прикрепить нельзя!',
    });
  });

  it('не даёт читать и менять чужой диалог', async () => {
    const ownerId = await createUser('owner');
    const strangerId = await createUser('stranger');
    const own = await chat.createDialog(ownerId, { ...DIALOG_BODY });

    for (const action of [
      () => chat.listMessages(strangerId, own.id),
      () =>
        chat.sendMessage(
          strangerId,
          own.id,
          { text: 'Чужое', clientId: randomUUID() },
          { files: [] },
        ),
      () => chat.updateDialog(strangerId, own.id, { title: 'Чужое' }),
      () => chat.removeDialog(strangerId, own.id),
    ]) {
      await expect(action()).rejects.toMatchObject({
        status: 404,
        message: 'Диалог не найден!',
      });
    }

    await expect(chat.listDialogs(strangerId)).resolves.toEqual([]);
  });

  it('удаляет диалог вместе с сообщениями, вложениями и файлами', async () => {
    const userId = await createUser('cascade');
    const created = await chat.createDialog(userId, { ...DIALOG_BODY });

    await chat.sendMessage(
      userId,
      created.id,
      { text: 'С файлом', clientId: randomUUID() },
      {
        files: [
          {
            buffer: PNG,
            fileName: 'brief.pdf',
            mimeType: 'application/pdf',
            size: PNG.length,
          },
        ],
      },
    );

    const prefix = `${userId}/${created.id}/`;
    const filesBefore = (await listFiles(UPLOAD_DIR)).filter((file) =>
      file.startsWith(prefix),
    );
    expect(filesBefore).toHaveLength(1);

    await chat.removeDialog(userId, created.id);

    await expect(
      prisma.dialog.count({ where: { id: created.id } }),
    ).resolves.toBe(0);
    await expect(
      prisma.message.count({ where: { dialogId: created.id } }),
    ).resolves.toBe(0);
    await expect(
      prisma.attachment.count({
        where: { message: { dialogId: created.id } },
      }),
    ).resolves.toBe(0);

    const filesAfter = (await listFiles(UPLOAD_DIR)).filter((file) =>
      file.startsWith(prefix),
    );
    expect(filesAfter).toHaveLength(0);
  });

  it('удаляет сообщения и вложения вместе с пользователем', async () => {
    const userId = await createUser('user-cascade');
    const created = await chat.createDialog(userId, { ...DIALOG_BODY });

    await chat.sendMessage(
      userId,
      created.id,
      { text: 'Сообщение', clientId: randomUUID() },
      {
        photo: {
          buffer: PNG,
          fileName: 'reference.png',
          mimeType: 'image/png',
          size: PNG.length,
        },
        files: [],
      },
    );

    await prisma.user.delete({ where: { id: userId } });

    await expect(
      prisma.dialog.count({ where: { id: created.id } }),
    ).resolves.toBe(0);
    await expect(
      prisma.attachment.count({
        where: { message: { dialogId: created.id } },
      }),
    ).resolves.toBe(0);
  });

  it('отвечает 404 на отсутствующий диалог и вложение', async () => {
    const userId = await createUser('missing');

    await expect(
      chat.listMessages(userId, randomUUID()),
    ).rejects.toMatchObject({ status: 404, message: 'Диалог не найден!' });
    await expect(
      chat.openAttachment(userId, randomUUID()),
    ).rejects.toMatchObject({
      status: 404,
      message: 'Вложение не найдено!',
    });
  });
});

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
