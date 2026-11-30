import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ChatMessage } from '../types/chat.js';
import { ChatRepository } from './chat.repository.js';

/**
 * Что здесь проверяем.
 *
 * Репозиторий отвечает за границу владельца, стабильный порядок истории,
 * повтор запроса по `clientId` и транзакции записи. База заменена моком
 * `PrismaService`: проверяются аргументы запросов, а не PostgreSQL. Реальную
 * запись и чтение проверяет `backend/test/chat-storage.e2e-spec.ts`.
 */

const USER_ID = '2f1c6a52-6f9f-4a4e-9b1f-9d1c1e0b8a11';
const DIALOG_ID = '6d0b4a3e-1f5c-4b8e-9a77-0c2d3e4f5a6b';
const CLIENT_ID = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const NOW = new Date('2026-11-30T10:00:00.000Z');

const DIALOG = {
  id: DIALOG_ID,
  title: 'Сделаем три сторис',
  createdAt: NOW,
  updatedAt: NOW,
};

const MESSAGE: ChatMessage = {
  id: '7e1f5b4a-2a6d-4c9f-8b88-1d2e3f4a5b6c',
  role: 'USER',
  text: 'Сделаем три сторис',
  createdAt: NOW,
};

const DIALOG_SELECT = {
  id: true,
  title: true,
  createdAt: true,
  updatedAt: true,
};

const MESSAGE_SELECT = {
  id: true,
  role: true,
  text: true,
  createdAt: true,
};

const MESSAGE_ORDER = [
  { createdAt: 'asc' },
  { id: 'asc' },
];

describe('ChatRepository', () => {
  let repository: ChatRepository;

  // Клиент транзакции: те же операции, что у PrismaService, но в моке.
  const tx = {
    dialog: { create: vi.fn(), update: vi.fn() },
    message: { create: vi.fn() },
  };

  const prisma = {
    dialog: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    message: {
      findUnique: vi.fn(),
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

  it('читает историю только своего диалога и по возрастанию времени', async () => {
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

  it('находит диалог с первым сообщением для повтора', async () => {
    prisma.dialog.findUnique.mockResolvedValue({
      ...DIALOG,
      messages: [MESSAGE],
    });

    await expect(
      repository.findDialogByUserAndClientId(USER_ID, CLIENT_ID),
    ).resolves.toEqual({ dialog: DIALOG, message: MESSAGE });

    expect(prisma.dialog.findUnique).toHaveBeenCalledWith({
      where: { userId_clientId: { userId: USER_ID, clientId: CLIENT_ID } },
      select: {
        ...DIALOG_SELECT,
        messages: {
          select: MESSAGE_SELECT,
          orderBy: MESSAGE_ORDER,
          take: 1,
        },
      },
    });
  });

  it('создаёт диалог и первое сообщение одной транзакцией', async () => {
    tx.dialog.create.mockResolvedValue(DIALOG);
    tx.message.create.mockResolvedValue(MESSAGE);

    await expect(
      repository.createDialogWithMessage(
        USER_ID,
        DIALOG.title,
        'Текст',
        CLIENT_ID,
      ),
    ).resolves.toEqual({ dialog: DIALOG, message: MESSAGE, replayed: false });

    expect(tx.dialog.create).toHaveBeenCalledWith({
      data: { userId: USER_ID, clientId: CLIENT_ID, title: DIALOG.title },
      select: DIALOG_SELECT,
    });
    expect(tx.message.create).toHaveBeenCalledWith({
      data: {
        dialogId: DIALOG_ID,
        clientId: CLIENT_ID,
        role: 'USER',
        text: 'Текст',
      },
      select: MESSAGE_SELECT,
    });
  });

  it('на повторе создания возвращает сохранённые записи', async () => {
    prisma.$transaction.mockRejectedValue(uniqueViolation());
    prisma.dialog.findUnique.mockResolvedValue({
      ...DIALOG,
      messages: [MESSAGE],
    });

    await expect(
      repository.createDialogWithMessage(
        USER_ID,
        DIALOG.title,
        'Текст',
        CLIENT_ID,
      ),
    ).resolves.toEqual({ dialog: DIALOG, message: MESSAGE, replayed: true });

    expect(prisma.dialog.findUnique).toHaveBeenCalledTimes(1);
  });

  it('не добавляет сообщение в чужой диалог и не создаёт дубль', async () => {
    prisma.dialog.findFirst.mockResolvedValue(null);

    await expect(
      repository.addMessageByUserId(USER_ID, DIALOG_ID, 'Текст', CLIENT_ID),
    ).resolves.toBeNull();

    expect(prisma.message.findUnique).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('на повторе отправки возвращает сохранённое сообщение', async () => {
    prisma.dialog.findFirst.mockResolvedValue({ id: DIALOG_ID });
    prisma.message.findUnique.mockResolvedValue(MESSAGE);

    await expect(
      repository.addMessageByUserId(USER_ID, DIALOG_ID, 'Повтор', CLIENT_ID),
    ).resolves.toEqual({ message: MESSAGE, replayed: true });

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('добавляет сообщение и обновляет время активности диалога', async () => {
    prisma.dialog.findFirst.mockResolvedValue({ id: DIALOG_ID });
    prisma.message.findUnique.mockResolvedValue(null);
    tx.message.create.mockResolvedValue(MESSAGE);
    tx.dialog.update.mockResolvedValue(DIALOG);

    await expect(
      repository.addMessageByUserId(
        USER_ID,
        DIALOG_ID,
        'Новый текст',
        CLIENT_ID,
      ),
    ).resolves.toEqual({ message: MESSAGE, replayed: false });

    expect(tx.message.create).toHaveBeenCalledWith({
      data: {
        dialogId: DIALOG_ID,
        clientId: CLIENT_ID,
        role: 'USER',
        text: 'Новый текст',
      },
      select: MESSAGE_SELECT,
    });
    expect(tx.dialog.update).toHaveBeenCalledWith({
      where: { id: DIALOG_ID },
      data: { updatedAt: expect.any(Date) },
    });
  });

  it('на гонке при отправке возвращает сообщение параллельного запроса', async () => {
    prisma.$transaction.mockRejectedValue(uniqueViolation());
    prisma.dialog.findFirst.mockResolvedValue({ id: DIALOG_ID });
    prisma.message.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(MESSAGE);

    await expect(
      repository.addMessageByUserId(USER_ID, DIALOG_ID, 'Текст', CLIENT_ID),
    ).resolves.toEqual({ message: MESSAGE, replayed: true });
  });

  it('пробрасывает ошибку, которая не является нарушением уникальности', async () => {
    prisma.dialog.findFirst.mockResolvedValue({ id: DIALOG_ID });
    prisma.message.findUnique.mockResolvedValue(null);
    prisma.$transaction.mockRejectedValue(new Error('boom'));

    await expect(
      repository.addMessageByUserId(USER_ID, DIALOG_ID, 'Текст', CLIENT_ID),
    ).rejects.toThrow('boom');
  });
});

/** Та же ошибка, что Prisma бросает при нарушении уникального индекса. */
function uniqueViolation(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: '7.10.1',
  });
}
