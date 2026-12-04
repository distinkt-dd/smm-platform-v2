import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Request, Response } from 'express';
import { TUserPublic } from '../../common/types/user.js';
import { AttachmentsController } from './attachments.controller.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import type { ChatMessage } from './types/chat.js';

/**
 * Что здесь проверяем.
 *
 * Контроллеры не принимают решений о данных: берут `req.user.id` из токена,
 * `:id` из пути, тело и файлы из запроса, затем вызывают сервис. Сервис
 * замокан, поэтому проверяются передача аргументов, статус повтора `200`
 * вместо `201`, заголовки выдачи файла и отсутствие подмены `404`.
 * Маршруты и валидация — в `backend/test/chat-api.e2e-spec.ts`.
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

const MESSAGE: ChatMessage = {
  id: '7e1f5b4a-2a6d-4c9f-8b88-1d2e3f4a5b6c',
  role: 'USER',
  text: '',
  createdAt: NOW,
  attachments: [
    {
      id: ATTACHMENT_ID,
      kind: 'PHOTO',
      fileName: 'photo.png',
      mimeType: 'image/png',
      size: 1024,
      url: `/me/attachments/${ATTACHMENT_ID}`,
    },
  ],
};

// Контроллеры читают только `req.user.id`, остальной `Request` не нужен.
const request = { user: { id: USER_ID } } as Request & { user: TUserPublic };

const CREATE_DIALOG_DTO = {
  title: DIALOG.title,
  description: 'Описание',
  workType: 'STORIES' as const,
};

function responseMock() {
  return { status: vi.fn(), setHeader: vi.fn() };
}

function fileMock(name: string, mimeType: string) {
  return {
    buffer: Buffer.from(name),
    originalname: name,
    mimetype: mimeType,
    size: 1024,
  };
}

describe('ChatController', () => {
  let controller: ChatController;

  const chatService = {
    listDialogs: vi.fn(),
    createDialog: vi.fn(),
    updateDialog: vi.fn(),
    removeDialog: vi.fn(),
    listMessages: vi.fn(),
    sendMessage: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [{ provide: ChatService, useValue: chatService }],
    }).compile();

    controller = module.get<ChatController>(ChatController);
  });

  it('отдаёт список диалогов авторизованного пользователя', async () => {
    chatService.listDialogs.mockResolvedValue([DIALOG]);

    await expect(controller.listDialogs(request)).resolves.toEqual([DIALOG]);
    expect(chatService.listDialogs).toHaveBeenCalledWith(USER_ID);
  });

  it('создаёт диалог и оставляет статус 201', async () => {
    chatService.createDialog.mockResolvedValue(DIALOG);

    await expect(
      controller.createDialog(CREATE_DIALOG_DTO, request),
    ).resolves.toEqual(DIALOG);
    expect(chatService.createDialog).toHaveBeenCalledWith(
      USER_ID,
      CREATE_DIALOG_DTO,
    );
  });

  it('изменяет и удаляет диалог по `:id`', async () => {
    chatService.updateDialog.mockResolvedValue(DIALOG);
    chatService.removeDialog.mockResolvedValue(undefined);

    await expect(
      controller.updateDialog(DIALOG_ID, { title: 'Новое' }, request),
    ).resolves.toEqual(DIALOG);
    expect(chatService.updateDialog).toHaveBeenCalledWith(USER_ID, DIALOG_ID, {
      title: 'Новое',
    });

    await expect(
      controller.removeDialog(DIALOG_ID, request),
    ).resolves.toBeUndefined();
    expect(chatService.removeDialog).toHaveBeenCalledWith(USER_ID, DIALOG_ID);
  });

  it('читает историю по `:id`', async () => {
    chatService.listMessages.mockResolvedValue([MESSAGE]);

    await expect(controller.listMessages(DIALOG_ID, request)).resolves.toEqual([
      MESSAGE,
    ]);
    expect(chatService.listMessages).toHaveBeenCalledWith(USER_ID, DIALOG_ID);
  });

  it('передаёт в сервис фото и файлы и оставляет статус 201', async () => {
    chatService.sendMessage.mockResolvedValue({
      message: MESSAGE,
      replayed: false,
    });
    const res = responseMock();
    const uploads = {
      photo: [fileMock('photo.png', 'image/png')],
      files: [fileMock('brief.pdf', 'application/pdf')],
    };

    await expect(
      controller.addMessage(
        DIALOG_ID,
        { clientId: CLIENT_ID },
        uploads,
        request,
        res as unknown as Response,
      ),
    ).resolves.toEqual(MESSAGE);

    expect(chatService.sendMessage).toHaveBeenCalledWith(
      USER_ID,
      DIALOG_ID,
      { clientId: CLIENT_ID },
      {
        photos: [
          {
            buffer: expect.any(Buffer),
            fileName: 'photo.png',
            mimeType: 'image/png',
            size: 1024,
          },
        ],
        files: [
          {
            buffer: expect.any(Buffer),
            fileName: 'brief.pdf',
            mimeType: 'application/pdf',
            size: 1024,
          },
        ],
      },
    );
    expect(res.status).not.toHaveBeenCalled();
  });

  it('на повторе отправки отдаёт 200 и сохранённое сообщение', async () => {
    chatService.sendMessage.mockResolvedValue({
      message: MESSAGE,
      replayed: true,
    });
    const res = responseMock();

    await expect(
      controller.addMessage(
        DIALOG_ID,
        { text: 'Повтор', clientId: CLIENT_ID },
        {},
        request,
        res as unknown as Response,
      ),
    ).resolves.toEqual(MESSAGE);

    expect(chatService.sendMessage).toHaveBeenCalledWith(
      USER_ID,
      DIALOG_ID,
      { text: 'Повтор', clientId: CLIENT_ID },
      { photos: [], files: [] },
    );
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('не подменяет 404 сервиса успешным ответом', async () => {
    chatService.listMessages.mockRejectedValue(
      new NotFoundException('Диалог не найден!'),
    );

    await expect(
      controller.listMessages(DIALOG_ID, request),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('AttachmentsController', () => {
  let controller: AttachmentsController;

  const stream = { pipe: vi.fn(), on: vi.fn() };
  const chatService = {
    openAttachment: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AttachmentsController],
      providers: [{ provide: ChatService, useValue: chatService }],
    }).compile();

    controller = module.get<AttachmentsController>(AttachmentsController);
  });

  it('отдаёт фото с заголовками для показа в браузере', async () => {
    chatService.openAttachment.mockResolvedValue({
      attachment: {
        fileName: 'Снимок экрана.png',
        mimeType: 'image/png',
        size: 1024,
        kind: 'PHOTO',
        storageKey: 'key',
      },
      stream,
    });
    const res = responseMock();

    await controller.download(
      ATTACHMENT_ID,
      request,
      res as unknown as Response,
    );

    expect(chatService.openAttachment).toHaveBeenCalledWith(
      USER_ID,
      ATTACHMENT_ID,
    );
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'image/png');
    expect(res.setHeader).toHaveBeenCalledWith('Content-Length', 1024);
    expect(res.setHeader).toHaveBeenCalledWith(
      'X-Content-Type-Options',
      'nosniff',
    );
    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Disposition',
      expect.stringContaining('inline; filename="'),
    );
    expect(stream.pipe).toHaveBeenCalledWith(res);
  });

  it('выдаёт обычный файл на скачивание', async () => {
    chatService.openAttachment.mockResolvedValue({
      attachment: {
        fileName: 'brief.pdf',
        mimeType: 'application/pdf',
        size: 2048,
        kind: 'FILE',
        storageKey: 'key',
      },
      stream,
    });
    const res = responseMock();

    await controller.download(
      ATTACHMENT_ID,
      request,
      res as unknown as Response,
    );

    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Disposition',
      expect.stringContaining('attachment; filename="'),
    );
  });

  it('не отдаёт чужое вложение', async () => {
    chatService.openAttachment.mockRejectedValue(
      new NotFoundException('Вложение не найдено!'),
    );

    await expect(
      controller.download(
        ATTACHMENT_ID,
        request,
        responseMock() as unknown as Response,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
