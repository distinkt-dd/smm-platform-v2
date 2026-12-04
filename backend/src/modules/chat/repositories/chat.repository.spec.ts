import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { PreparedAttachment, StoredMessage } from '../types/chat.js';
import { ChatRepository } from './chat.repository.js';

/**
 * Что здесь проверяем.
 *
 * Репозиторий отвечает за границу владельца, стабильный порядок истории,
 * повтор запроса по `clientId`, запись вложений в одной транзакции и поиск
 * ключей файлов перед удалением диалога. База заменена моком `PrismaService`:
 * проверяются аргументы запросов, а не PostgreSQL. Реальную запись, чтение и
 * каскад проверяет `backend/test/chat-storage.e2e-spec.ts`.
 */

const USER_ID = '2f1c6a52-6f9f-4a4e-9b1f-9d1c1e0b8a11';
const DIALOG_ID = '6d0b4a3e-1f5c-4b8e-9a77-0c2d3e4f5a6b';
const CLIENT_ID = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const ATTACHMENT_ID = '9c8b7a65-4321-4fed-8cba-0987654321fe';
const NOW = new Date('2026-11-30T10:00:00.000Z');

const DIALOG = {
  id: DIALOG_ID,
  title: 'Сторис про уход',
  description: null,
  workType: 'STORIES' as const,
  createdAt: NOW,
  updatedAt: NOW,
};

const MESSAGE: StoredMessage = {
  id: '7e1f5b4a-2a6d-4c9f-8b88-1d2e3f4a5b6c',
  role: 'USER',
  text: 'Сделаем три сторис',
  createdAt: NOW,
  attachments: [
    {
      id: ATTACHMENT_ID,
      kind: 'PHOTO',
      fileName: 'photo.png',
      mimeType: 'image/png',
      size: 1024,
    },
  ],
};

const PREPARED: PreparedAttachment = {
  id: ATTACHMENT_ID,
  kind: 'PHOTO',
  fileName: 'photo.png',
  mimeType: 'image/png',
  size: 1024,
  storageKey: `${USER_ID}/${DIALOG_ID}/${ATTACHMENT_ID}.png`,
};

const DIALOG_SELECT = {
  id: true,
  title: true,
  description: true,
  workType: true,
  createdAt: true,
  updatedAt: true,
};

const MESSAGE_SELECT = {
  id: true,
  role: true,
  text: true,
  postGeneration: true,
  createdAt: true,
  attachments: {
    select: {
      id: true,
      kind: true,
      fileName: true,
      mimeType: true,
      size: true,
    },
    orderBy: [
      { kind: 'asc' },
      { createdAt: 'asc' },
      { id: 'asc' },
    ],
  },
};

const MESSAGE_ORDER = [{ createdAt: 'asc' }, { id: 'asc' }];

describe('ChatRepository', () => {
  let repository: ChatRepository;

  // Клиент транзакции: те же операции, что у PrismaService, но в моке.
  const tx = {
    dialog: { update: vi.fn() },
    message: { create: vi.fn(), findUniqueOrThrow: vi.fn() },
    attachment: { createMany: vi.fn() },
  };

  const prisma = {
    dialog: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
    },
    message: {
      findUnique: vi.fn(),
    },
    attachment: {
      groupBy: vi.fn(),
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.$transaction.mockImplementation(
      async (callback: (client: typeof tx) => Promise<unknown>) =>
        callback(tx),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = module.get<ChatRepository>(ChatRepository);
  });

  it('создаёт диалог с полями пользователя', async () => {
    prisma.dialog.create.mockResolvedValue(DIALOG);

    await expect(
      repository.createDialog(USER_ID, {
        title: DIALOG.title,
        description: 'Описание',
        workType: 'STORIES',
      }),
    ).resolves.toEqual(DIALOG);

    expect(prisma.dialog.create).toHaveBeenCalledWith({
      data: {
        userId: USER_ID,
        title: DIALOG.title,
        description: 'Описание',
        workType: 'STORIES',
      },
      select: DIALOG_SELECT,
    });
  });

  it('изменяет диалог владельца и возвращает свежие поля', async () => {
    prisma.dialog.updateMany.mockResolvedValue({ count: 1 });
    prisma.dialog.findFirst.mockResolvedValue(DIALOG);

    await expect(
      repository.updateDialogByUserId(USER_ID, DIALOG_ID, {
        title: 'Новое',
      }),
    ).resolves.toEqual(DIALOG);

    expect(prisma.dialog.updateMany).toHaveBeenCalledWith({
      where: { id: DIALOG_ID, userId: USER_ID },
      data: { title: 'Новое' },
    });
  });

  it('возвращает null, когда изменять нечего: запись чужая или отсутствует', async () => {
    prisma.dialog.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      repository.updateDialogByUserId(USER_ID, DIALOG_ID, { title: 'Новое' }),
    ).resolves.toBeNull();
    expect(prisma.dialog.findFirst).not.toHaveBeenCalled();
  });

  it('перед удалением диалога собирает ключи файлов', async () => {
    prisma.dialog.findFirst.mockResolvedValue({
      messages: [
        { attachments: [{ storageKey: PREPARED.storageKey }] },
        { attachments: [] },
      ],
    });

    await expect(
      repository.deleteDialogByUserId(USER_ID, DIALOG_ID),
    ).resolves.toEqual([PREPARED.storageKey]);
    expect(prisma.dialog.delete).toHaveBeenCalledWith({
      where: { id: DIALOG_ID },
    });
  });

  it('не удаляет чужой диалог', async () => {
    prisma.dialog.findFirst.mockResolvedValue(null);

    await expect(
      repository.deleteDialogByUserId(USER_ID, DIALOG_ID),
    ).resolves.toBeNull();
    expect(prisma.dialog.delete).not.toHaveBeenCalled();
  });

  it('отдаёт диалоги владельца, последний изменённый первым', async () => {
    prisma.dialog.findMany.mockResolvedValue([DIALOG]);

    await expect(repository.findDialogsByUserId(USER_ID)).resolves.toEqual([
      DIALOG,
    ]);

    expect(prisma.dialog.findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      select: DIALOG_SELECT,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
    });
  });

  it('читает историю только своего диалога вместе с вложениями', async () => {
    prisma.dialog.findFirst.mockResolvedValue({ messages: [MESSAGE] });

    await expect(
      repository.findMessagesByUserId(USER_ID, DIALOG_ID),
    ).resolves.toEqual([MESSAGE]);

    expect(prisma.dialog.findFirst).toHaveBeenCalledWith({
      where: { id: DIALOG_ID, userId: USER_ID },
      select: {
        messages: {
          select: MESSAGE_SELECT,
          orderBy: MESSAGE_ORDER,
        },
      },
    });
  });

  it('возвращает null, когда диалога нет или он чужой', async () => {
    prisma.dialog.findFirst.mockResolvedValue(null);

    await expect(
      repository.findMessagesByUserId(USER_ID, DIALOG_ID),
    ).resolves.toBeNull();
  });

  it('не добавляет сообщение в чужой диалог', async () => {
    prisma.dialog.findFirst.mockResolvedValue(null);

    await expect(
      repository.addMessageByUserId(
        USER_ID,
        DIALOG_ID,
        'Текст',
        CLIENT_ID,
        [],
      ),
    ).resolves.toBeNull();

    expect(prisma.message.findUnique).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('на повторе отправки возвращает сохранённое сообщение', async () => {
    prisma.dialog.findFirst.mockResolvedValue({ id: DIALOG_ID });
    prisma.message.findUnique.mockResolvedValue(MESSAGE);

    await expect(
      repository.addMessageByUserId(
        USER_ID,
        DIALOG_ID,
        'Повтор',
        CLIENT_ID,
        [],
      ),
    ).resolves.toEqual({ message: MESSAGE, replayed: true });

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('пишет сообщение, вложения и время активности одной транзакцией', async () => {
    prisma.dialog.findFirst.mockResolvedValue({ id: DIALOG_ID });
    prisma.message.findUnique.mockResolvedValue(null);
    tx.message.create.mockResolvedValue({ id: MESSAGE.id });
    tx.message.findUniqueOrThrow.mockResolvedValue(MESSAGE);
    tx.dialog.update.mockResolvedValue(DIALOG);

    await expect(
      repository.addMessageByUserId(
        USER_ID,
        DIALOG_ID,
        'Новый текст',
        CLIENT_ID,
        [PREPARED],
      ),
    ).resolves.toEqual({ message: MESSAGE, replayed: false });

    expect(tx.message.create).toHaveBeenCalledWith({
      data: {
        dialogId: DIALOG_ID,
        clientId: CLIENT_ID,
        role: 'USER',
        text: 'Новый текст',
      },
      select: { id: true },
    });
    expect(tx.attachment.createMany).toHaveBeenCalledWith({
      data: [
        {
          id: PREPARED.id,
          messageId: MESSAGE.id,
          kind: 'PHOTO',
          fileName: 'photo.png',
          mimeType: 'image/png',
          size: 1024,
          storageKey: PREPARED.storageKey,
        },
      ],
    });
    expect(tx.dialog.update).toHaveBeenCalledWith({
      where: { id: DIALOG_ID },
      data: { updatedAt: expect.any(Date) },
    });
  });

  it('не создаёт вложения, когда сообщение без файлов', async () => {
    prisma.dialog.findFirst.mockResolvedValue({ id: DIALOG_ID });
    prisma.message.findUnique.mockResolvedValue(null);
    tx.message.create.mockResolvedValue({ id: MESSAGE.id });
    tx.message.findUniqueOrThrow.mockResolvedValue({
      ...MESSAGE,
      attachments: [],
    });

    await repository.addMessageByUserId(
      USER_ID,
      DIALOG_ID,
      'Текст',
      CLIENT_ID,
      [],
    );

    expect(tx.attachment.createMany).not.toHaveBeenCalled();
  });

  it('на гонке при отправке возвращает сообщение параллельного запроса', async () => {
    prisma.dialog.findFirst.mockResolvedValue({ id: DIALOG_ID });
    prisma.message.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(MESSAGE);
    prisma.$transaction.mockRejectedValue(uniqueViolation());

    await expect(
      repository.addMessageByUserId(
        USER_ID,
        DIALOG_ID,
        'Текст',
        CLIENT_ID,
        [],
      ),
    ).resolves.toEqual({ message: MESSAGE, replayed: true });
  });

  it('пробрасывает ошибку, которая не является нарушением уникальности', async () => {
    prisma.dialog.findFirst.mockResolvedValue({ id: DIALOG_ID });
    prisma.message.findUnique.mockResolvedValue(null);
    prisma.$transaction.mockRejectedValue(new Error('boom'));

    await expect(
      repository.addMessageByUserId(
        USER_ID,
        DIALOG_ID,
        'Текст',
        CLIENT_ID,
        [],
      ),
    ).rejects.toThrow('boom');
  });

  it('считает вложения диалога по видам', async () => {
    prisma.attachment.groupBy.mockResolvedValue([
      { kind: 'PHOTO', _count: { _all: 2 } },
      { kind: 'FILE', _count: { _all: 1 } },
    ]);

    await expect(
      repository.countAttachmentsByDialogId(DIALOG_ID),
    ).resolves.toEqual({ photos: 2, files: 1 });

    expect(prisma.attachment.groupBy).toHaveBeenCalledWith({
      by: ['kind'],
      where: { message: { dialogId: DIALOG_ID } },
      _count: { _all: true },
    });
  });

  it('ищет вложение только у владельца диалога', async () => {
    const attachment = {
      fileName: 'photo.png',
      mimeType: 'image/png',
      size: 1024,
      kind: 'PHOTO',
      storageKey: PREPARED.storageKey,
    };
    prisma.attachment.findFirst.mockResolvedValue(attachment);

    await expect(
      repository.findAttachmentByUserId(USER_ID, ATTACHMENT_ID),
    ).resolves.toEqual(attachment);

    expect(prisma.attachment.findFirst).toHaveBeenCalledWith({
      where: { id: ATTACHMENT_ID, message: { dialog: { userId: USER_ID } } },
      select: {
        fileName: true,
        mimeType: true,
        size: true,
        kind: true,
        storageKey: true,
      },
    });
  });
});

/** Та же ошибка, что Prisma бросает при нарушении уникального индекса. */
function uniqueViolation(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: '7.10.1',
  });
}
