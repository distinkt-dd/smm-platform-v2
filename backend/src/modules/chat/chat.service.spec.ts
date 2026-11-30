import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service.js';
import { ChatRepository } from './repositories/chat.repository.js';
import {
  ChatMessage,
  CreateDialogResult,
  CreatedDialog,
} from './types/chat.js';

/**
 * Что здесь проверяем.
 *
 * `ChatService` отвечает за то, что не зависит от базы: обрезает текст,
 * собирает заголовок диалога и превращает отказ репозитория (`null`) в `404`.
 * Репозиторий заменён моком, поэтому тест не требует PostgreSQL.
 * Маршруты, коды ответов и валидация проверяются в `chat.controller.spec.ts`
 * и `backend/test/chat-api.e2e-spec.ts`.
 */

const USER_ID = '2f1c6a52-6f9f-4a4e-9b1f-9d1c1e0b8a11';
const DIALOG_ID = '6d0b4a3e-1f5c-4b8e-9a77-0c2d3e4f5a6b';
const CLIENT_ID = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const NOW = new Date('2026-11-30T10:00:00.000Z');

const MESSAGE: ChatMessage = {
  id: '7e1f5b4a-2a6d-4c9f-8b88-1d2e3f4a5b6c',
  role: 'USER',
  text: 'Сделаем три сторис',
  createdAt: NOW,
};

const CREATED: CreatedDialog = {
  dialog: {
    id: DIALOG_ID,
    title: MESSAGE.text,
    createdAt: NOW,
    updatedAt: NOW,
  },
  message: MESSAGE,
};

// Новый диалог и повтор с тем же `clientId`: сервис отдаёт ответ репозитория
// как есть, признак `replayed` задаёт HTTP-статус.
const CREATED_RESULT: CreateDialogResult = { ...CREATED, replayed: false };
const REPLAYED_RESULT: CreateDialogResult = { ...CREATED, replayed: true };

describe('ChatService', () => {
  let service: ChatService;

  const chatRepository = {
    createDialogWithMessage: vi.fn(),
    findDialogsByUserId: vi.fn(),
    findMessagesByUserId: vi.fn(),
    addMessageByUserId: vi.fn(),
  };

  beforeEach(async () => {
    chatRepository.createDialogWithMessage.mockReset();
    chatRepository.findDialogsByUserId.mockReset();
    chatRepository.findMessagesByUserId.mockReset();
    chatRepository.addMessageByUserId.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: ChatRepository, useValue: chatRepository },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
  });

  it('создаёт диалог из обрезанного текста и схлопнутого заголовка', async () => {
    chatRepository.createDialogWithMessage.mockResolvedValue(CREATED_RESULT);

    await expect(
      service.createDialog(USER_ID, {
        text: '  Сделаем\n три   сторис  ',
        clientId: CLIENT_ID,
      }),
    ).resolves.toEqual(CREATED_RESULT);

    // В сообщении сохраняется перенос строки, в заголовке — нет.
    expect(chatRepository.createDialogWithMessage).toHaveBeenCalledWith(
      USER_ID,
      'Сделаем три сторис',
      'Сделаем\n три   сторис',
      CLIENT_ID,
    );
  });

  it('обрезает заголовок по границе символа и не разрезает эмодзи', async () => {
    chatRepository.createDialogWithMessage.mockResolvedValue(CREATED);

    const text = 'а'.repeat(59) + '😊' + 'дальше';
    await service.createDialog(USER_ID, { text, clientId: CLIENT_ID });

    const title = chatRepository.createDialogWithMessage.mock.calls[0][1];
    expect(title).toBe('а'.repeat(59) + '😊');
    expect(Array.from(title)).toHaveLength(60);
  });

  it('обрезает длинный заголовок до 60 символов', async () => {
    chatRepository.createDialogWithMessage.mockResolvedValue(CREATED);

    await service.createDialog(USER_ID, {
      text: 'б'.repeat(61),
      clientId: CLIENT_ID,
    });

    expect(chatRepository.createDialogWithMessage.mock.calls[0][1]).toBe(
      'б'.repeat(60),
    );
  });

  it('пробрасывает признак повтора создания диалога', async () => {
    chatRepository.createDialogWithMessage.mockResolvedValue(REPLAYED_RESULT);

    await expect(
      service.createDialog(USER_ID, { text: 'Текст', clientId: CLIENT_ID }),
    ).resolves.toEqual(REPLAYED_RESULT);
  });

  it('возвращает диалоги владельца в порядке репозитория', async () => {
    const dialogs = [CREATED.dialog];
    chatRepository.findDialogsByUserId.mockResolvedValue(dialogs);

    await expect(service.listDialogs(USER_ID)).resolves.toEqual(dialogs);
    expect(chatRepository.findDialogsByUserId).toHaveBeenCalledWith(USER_ID);
  });

  it('отдаёт историю диалога', async () => {
    chatRepository.findMessagesByUserId.mockResolvedValue([MESSAGE]);

    await expect(service.listMessages(USER_ID, DIALOG_ID)).resolves.toEqual([
      MESSAGE,
    ]);
    expect(chatRepository.findMessagesByUserId).toHaveBeenCalledWith(
      USER_ID,
      DIALOG_ID,
    );
  });

  it('отвечает 404, когда диалога нет или он чужой', async () => {
    chatRepository.findMessagesByUserId.mockResolvedValue(null);

    await expect(
      service.listMessages(USER_ID, DIALOG_ID),
    ).rejects.toMatchObject({
      status: 404,
      message: 'Диалог не найден!',
    });
  });

  it('добавляет сообщение в диалог и отдаёт его', async () => {
    chatRepository.addMessageByUserId.mockResolvedValue({
      message: MESSAGE,
      replayed: false,
    });

    await expect(
      service.addMessage(USER_ID, DIALOG_ID, {
        text: '  Добавим уточнение  ',
        clientId: CLIENT_ID,
      }),
    ).resolves.toEqual({ message: MESSAGE, replayed: false });

    expect(chatRepository.addMessageByUserId).toHaveBeenCalledWith(
      USER_ID,
      DIALOG_ID,
      'Добавим уточнение',
      CLIENT_ID,
    );
  });

  it('пробрасывает признак повтора отправки сообщения', async () => {
    chatRepository.addMessageByUserId.mockResolvedValue({
      message: MESSAGE,
      replayed: true,
    });

    await expect(
      service.addMessage(USER_ID, DIALOG_ID, {
        text: 'Повтор',
        clientId: CLIENT_ID,
      }),
    ).resolves.toEqual({ message: MESSAGE, replayed: true });
  });

  it('отвечает 404, когда добавлять некуда', async () => {
    chatRepository.addMessageByUserId.mockResolvedValue(null);

    await expect(
      service.addMessage(USER_ID, DIALOG_ID, {
        text: 'Текст',
        clientId: CLIENT_ID,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(chatRepository.addMessageByUserId).toHaveBeenCalledTimes(1);
  });
});
