import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Request, Response } from 'express';
import { TUserPublic } from '../../common/types/user.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import { ChatMessage, CreatedDialog } from './types/chat.js';

/**
 * Что здесь проверяем.
 *
 * Контроллер диалогов не принимает решений о данных: он берёт `req.user.id`
 * из токена, `:id` из пути и тело, а затем вызывает сервис. Сервис замокан,
 * поэтому здесь проверяется передача аргументов и HTTP-статус повтора
 * (`200` вместо `201`). Маршруты, валидация и изоляция пользователей —
 * в `backend/test/chat-api.e2e-spec.ts`.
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

const DTO = { text: MESSAGE.text, clientId: CLIENT_ID };

// Контроллер читает только `req.user.id`, поэтому остальной `Request` не нужен.
const request = { user: { id: USER_ID } } as Request & { user: TUserPublic };

/** Ответ Express, у которого контроллер меняет только статус. */
function responseMock() {
  return { status: vi.fn() };
}

describe('ChatController', () => {
  let controller: ChatController;

  const chatService = {
    listDialogs: vi.fn(),
    createDialog: vi.fn(),
    listMessages: vi.fn(),
    addMessage: vi.fn(),
  };

  beforeEach(async () => {
    chatService.listDialogs.mockReset();
    chatService.createDialog.mockReset();
    chatService.listMessages.mockReset();
    chatService.addMessage.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [{ provide: ChatService, useValue: chatService }],
    }).compile();

    controller = module.get<ChatController>(ChatController);
  });

  it('отдаёт список диалогов авторизованного пользователя', async () => {
    chatService.listDialogs.mockResolvedValue([CREATED.dialog]);

    await expect(controller.listDialogs(request)).resolves.toEqual([
      CREATED.dialog,
    ]);

    // Владелец берётся из токена, а не из запроса.
    expect(chatService.listDialogs).toHaveBeenCalledWith(USER_ID);
  });

  it('создаёт диалог и оставляет статус создания 201', async () => {
    chatService.createDialog.mockResolvedValue({
      ...CREATED,
      replayed: false,
    });
    const res = responseMock();

    await expect(controller.createDialog(DTO, request, res as unknown as Response)).resolves.toEqual(
      CREATED,
    );

    expect(chatService.createDialog).toHaveBeenCalledWith(USER_ID, DTO);
    // Статус не менялся: Nest отдаст 201, объявленный для POST.
    expect(res.status).not.toHaveBeenCalled();
  });

  it('на повторе создания отдаёт 200 и сохранённые записи без признака повтора', async () => {
    chatService.createDialog.mockResolvedValue({
      ...CREATED,
      replayed: true,
    });
    const res = responseMock();

    await expect(controller.createDialog(DTO, request, res as unknown as Response)).resolves.toEqual(
      CREATED,
    );

    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('читает историю по `:id` от имени авторизованного пользователя', async () => {
    chatService.listMessages.mockResolvedValue([MESSAGE]);

    await expect(
      controller.listMessages(DIALOG_ID, request),
    ).resolves.toEqual([MESSAGE]);

    expect(chatService.listMessages).toHaveBeenCalledWith(USER_ID, DIALOG_ID);
  });

  it('добавляет сообщение и оставляет статус создания 201', async () => {
    chatService.addMessage.mockResolvedValue({
      message: MESSAGE,
      replayed: false,
    });
    const res = responseMock();

    await expect(
      controller.addMessage(DIALOG_ID, DTO, request, res as unknown as Response),
    ).resolves.toEqual(MESSAGE);

    expect(chatService.addMessage).toHaveBeenCalledWith(USER_ID, DIALOG_ID, DTO);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('на повторе отправки отдаёт 200 и сохранённое сообщение', async () => {
    chatService.addMessage.mockResolvedValue({
      message: MESSAGE,
      replayed: true,
    });
    const res = responseMock();

    await expect(
      controller.addMessage(DIALOG_ID, DTO, request, res as unknown as Response),
    ).resolves.toEqual(MESSAGE);

    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('не подменяет 404 сервиса успешным ответом', async () => {
    chatService.listMessages.mockRejectedValue(
      new NotFoundException('Диалог не найден!'),
    );
    const res = responseMock();

    await expect(
      controller.listMessages(DIALOG_ID, request),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(res.status).not.toHaveBeenCalled();

    chatService.addMessage.mockRejectedValue(
      new NotFoundException('Диалог не найден!'),
    );

    await expect(
      controller.addMessage(DIALOG_ID, DTO, request, res as unknown as Response),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(res.status).not.toHaveBeenCalled();
  });
});
