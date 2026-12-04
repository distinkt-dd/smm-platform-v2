import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AttachmentsService } from './attachments.service.js';
import { ChatService } from './chat.service.js';
import { ChatRepository } from './repositories/chat.repository.js';
import type {
  PreparedAttachment,
  StoredMessage,
  UploadedAttachment,
} from './types/chat.js';

/**
 * Что здесь проверяем.
 *
 * `ChatService` отвечает за то, что не зависит от базы: нормализацию полей
 * диалога, проверку пустых изменений, лимиты вложений и превращение отказа
 * репозитория (`null`) в `404`. Репозиторий и хранилище заменены моками,
 * поэтому тест не требует PostgreSQL. HTTP-статусы и валидация тела —
 * в `chat.controller.spec.ts` и `backend/test/chat-api.e2e-spec.ts`.
 */

const USER_ID = '2f1c6a52-6f9f-4a4e-9b1f-9d1c1e0b8a11';
const DIALOG_ID = '6d0b4a3e-1f5c-4b8e-9a77-0c2d3e4f5a6b';
const CLIENT_ID = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const ATTACHMENT_ID = '9c8b7a65-4321-4fed-8cba-0987654321fe';
const NOW = new Date('2026-11-30T10:00:00.000Z');

const DIALOG = {
  id: DIALOG_ID,
  title: 'Сторис про уход',
  description: 'Мягкий тон, без сложных терминов',
  workType: 'STORIES' as const,
  createdAt: NOW,
  updatedAt: NOW,
};

const STORED_MESSAGE: StoredMessage = {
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

const PHOTO: UploadedAttachment = {
  buffer: Buffer.from('photo'),
  fileName: 'photo.png',
  mimeType: 'image/png',
  size: 1024,
};

const DOCUMENT: UploadedAttachment = {
  buffer: Buffer.from('file'),
  fileName: 'brief.pdf',
  mimeType: 'application/pdf',
  size: 2048,
};

const PREPARED_PHOTO: PreparedAttachment = {
  id: ATTACHMENT_ID,
  kind: 'PHOTO',
  fileName: 'photo.png',
  mimeType: 'image/png',
  size: 1024,
  storageKey: `${USER_ID}/${DIALOG_ID}/${ATTACHMENT_ID}.png`,
};

const PREPARED_DOCUMENT: PreparedAttachment = {
  id: '1b2c3d4e-5f60-4718-9a2b-3c4d5e6f7a8b',
  kind: 'FILE',
  fileName: 'brief.pdf',
  mimeType: 'application/pdf',
  size: 2048,
  storageKey: `${USER_ID}/${DIALOG_ID}/1b2c3d4e-5f60-4718-9a2b-3c4d5e6f7a8b.pdf`,
};

const stream = { pipe: vi.fn(), on: vi.fn() };

describe('ChatService', () => {
  let service: ChatService;

  const chatRepository = {
    createDialog: vi.fn(),
    updateDialogByUserId: vi.fn(),
    deleteDialogByUserId: vi.fn(),
    findDialogsByUserId: vi.fn(),
    findMessagesByUserId: vi.fn(),
    findMessageByDialogAndClientId: vi.fn(),
    findDialogByUserId: vi.fn(),
    addMessageByUserId: vi.fn(),
    countAttachmentsByDialogId: vi.fn(),
    findAttachmentByUserId: vi.fn(),
  };

  const attachmentsService = {
    saveUploads: vi.fn(),
    remove: vi.fn(),
    exists: vi.fn(),
    read: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    chatRepository.findDialogByUserId.mockResolvedValue(DIALOG);
    chatRepository.findMessageByDialogAndClientId.mockResolvedValue(null);
    chatRepository.countAttachmentsByDialogId.mockResolvedValue({
      photos: 0,
      files: 0,
    });
    attachmentsService.exists.mockResolvedValue(true);
    attachmentsService.read.mockReturnValue(stream);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: ChatRepository, useValue: chatRepository },
        { provide: AttachmentsService, useValue: attachmentsService },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
  });

  it('создаёт диалог, обрезая название и очищая пустое описание', async () => {
    chatRepository.createDialog.mockResolvedValue(DIALOG);

    await expect(
      service.createDialog(USER_ID, {
        title: '  Сторис про уход  ',
        description: '   ',
        workType: 'STORIES',
      }),
    ).resolves.toEqual(DIALOG);

    expect(chatRepository.createDialog).toHaveBeenCalledWith(USER_ID, {
      title: 'Сторис про уход',
      description: null,
      workType: 'STORIES',
    });
  });

  it('изменяет только переданные поля диалога', async () => {
    chatRepository.updateDialogByUserId.mockResolvedValue(DIALOG);

    await service.updateDialog(USER_ID, DIALOG_ID, { title: '  Новое  ' });

    expect(chatRepository.updateDialogByUserId).toHaveBeenCalledWith(
      USER_ID,
      DIALOG_ID,
      {
        title: 'Новое',
        description: undefined,
        workType: undefined,
      },
    );
  });

  it('очищает описание пустой строкой', async () => {
    chatRepository.updateDialogByUserId.mockResolvedValue({
      ...DIALOG,
      description: null,
    });

    await service.updateDialog(USER_ID, DIALOG_ID, { description: '   ' });

    expect(chatRepository.updateDialogByUserId).toHaveBeenCalledWith(
      USER_ID,
      DIALOG_ID,
      {
        title: undefined,
        description: null,
        workType: undefined,
      },
    );
  });

  it('отклоняет изменение без полей до обращения к базе', async () => {
    await expect(
      service.updateDialog(USER_ID, DIALOG_ID, {}),
    ).rejects.toMatchObject({
      status: 400,
      message: 'Нужно передать хотя бы одно поле для изменения!',
    });

    expect(chatRepository.updateDialogByUserId).not.toHaveBeenCalled();
  });

  it('отвечает 404, когда изменяемого или удаляемого диалога нет', async () => {
    chatRepository.updateDialogByUserId.mockResolvedValue(null);
    chatRepository.deleteDialogByUserId.mockResolvedValue(null);

    await expect(
      service.updateDialog(USER_ID, DIALOG_ID, { title: 'Новое' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.removeDialog(USER_ID, DIALOG_ID),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('удаляет файлы диалога вместе с записью', async () => {
    chatRepository.deleteDialogByUserId.mockResolvedValue([
      PREPARED_PHOTO.storageKey,
    ]);

    await service.removeDialog(USER_ID, DIALOG_ID);

    expect(attachmentsService.remove).toHaveBeenCalledWith([
      PREPARED_PHOTO.storageKey,
    ]);
  });

  it('отдаёт историю с путями вложений', async () => {
    chatRepository.findMessagesByUserId.mockResolvedValue([STORED_MESSAGE]);

    await expect(service.listMessages(USER_ID, DIALOG_ID)).resolves.toEqual([
      {
        ...STORED_MESSAGE,
        attachments: [
          {
            ...STORED_MESSAGE.attachments[0],
            url: `/me/attachments/${ATTACHMENT_ID}`,
          },
        ],
      },
    ]);
  });

  it('отвечает 404, когда истории нет', async () => {
    chatRepository.findMessagesByUserId.mockResolvedValue(null);

    await expect(
      service.listMessages(USER_ID, DIALOG_ID),
    ).rejects.toMatchObject({ status: 404, message: 'Диалог не найден!' });
  });

  it('отправляет текст без вложений', async () => {
    chatRepository.addMessageByUserId.mockResolvedValue({
      message: { ...STORED_MESSAGE, attachments: [] },
      replayed: false,
    });

    await expect(
      service.sendMessage(
        USER_ID,
        DIALOG_ID,
        { text: '  Добавим уточнение  ', clientId: CLIENT_ID },
        { files: [] },
      ),
    ).resolves.toEqual({
      message: { ...STORED_MESSAGE, attachments: [] },
      replayed: false,
    });

    expect(chatRepository.addMessageByUserId).toHaveBeenCalledWith(
      USER_ID,
      DIALOG_ID,
      'Добавим уточнение',
      CLIENT_ID,
      [],
    );
    expect(attachmentsService.saveUploads).not.toHaveBeenCalled();
  });

  it('отклоняет пустое сообщение без вложений', async () => {
    await expect(
      service.sendMessage(
        USER_ID,
        DIALOG_ID,
        { text: '   ', clientId: CLIENT_ID },
        { files: [] },
      ),
    ).rejects.toMatchObject({
      status: 400,
      message: 'Текст сообщения не должен быть пустым!',
    });
  });

  it('отклоняет сообщение без текста и без вложений', async () => {
    await expect(
      service.sendMessage(USER_ID, DIALOG_ID, { clientId: CLIENT_ID }, {
        files: [],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('сохраняет фото и файл и отдаёт сообщение с путями', async () => {
    attachmentsService.saveUploads.mockResolvedValue([
      PREPARED_PHOTO,
      PREPARED_DOCUMENT,
    ]);
    chatRepository.addMessageByUserId.mockResolvedValue({
      message: STORED_MESSAGE,
      replayed: false,
    });

    const result = await service.sendMessage(
      USER_ID,
      DIALOG_ID,
      { clientId: CLIENT_ID },
      { photo: PHOTO, files: [DOCUMENT] },
    );

    expect(attachmentsService.saveUploads).toHaveBeenCalledWith(
      USER_ID,
      DIALOG_ID,
      [PHOTO, DOCUMENT],
    );
    expect(result.message.attachments[0].url).toBe(
      `/me/attachments/${ATTACHMENT_ID}`,
    );
  });

  it('отклоняет одиннадцать фото в сообщении', async () => {
    const files = Array.from({ length: 11 }, (_, i) => ({ ...PHOTO, fileName: `photo-${i}.png` }));
    await expect(
      service.sendMessage(USER_ID, DIALOG_ID, { clientId: CLIENT_ID }, {
        files,
      }),
    ).rejects.toMatchObject({
      status: 400,
      message: 'В диалоге уже 10 фото-референсов — больше прикрепить нельзя!',
    });

    expect(attachmentsService.saveUploads).not.toHaveBeenCalled();
  });

  it('отклоняет больше трёх файлов в сообщении', async () => {
    const files = Array.from({ length: 4 }, (_, index) => ({
      ...DOCUMENT,
      fileName: `file-${index}.pdf`,
    }));

    await expect(
      service.sendMessage(USER_ID, DIALOG_ID, { clientId: CLIENT_ID }, {
        files,
      }),
    ).rejects.toMatchObject({
      status: 400,
      message: 'К сообщению можно прикрепить не больше 3 файлов!',
    });
  });

  it('не даёт превысить лимит фото-референсов диалога', async () => {
    chatRepository.countAttachmentsByDialogId.mockResolvedValue({
      photos: 10,
      files: 0,
    });

    await expect(
      service.sendMessage(USER_ID, DIALOG_ID, { clientId: CLIENT_ID }, {
        photo: PHOTO,
        files: [],
      }),
    ).rejects.toMatchObject({
      status: 400,
      message: 'В диалоге уже 10 фото-референсов — больше прикрепить нельзя!',
    });

    expect(attachmentsService.saveUploads).not.toHaveBeenCalled();
  });

  it('не даёт превысить лимит файлов диалога', async () => {
    chatRepository.countAttachmentsByDialogId.mockResolvedValue({
      photos: 0,
      files: 3,
    });

    await expect(
      service.sendMessage(USER_ID, DIALOG_ID, { clientId: CLIENT_ID }, {
        files: [DOCUMENT],
      }),
    ).rejects.toMatchObject({
      status: 400,
      message: 'В диалоге уже 3 файла — больше прикрепить нельзя!',
    });
  });

  it('на повторе не сохраняет файлы и отдаёт прежнее сообщение', async () => {
    chatRepository.findMessageByDialogAndClientId.mockResolvedValue(
      STORED_MESSAGE,
    );

    await expect(
      service.sendMessage(USER_ID, DIALOG_ID, { clientId: CLIENT_ID }, {
        photo: PHOTO,
        files: [],
      }),
    ).resolves.toMatchObject({ replayed: true });

    expect(attachmentsService.saveUploads).not.toHaveBeenCalled();
  });

  it('убирает сохранённые файлы, если запись в базу не удалась', async () => {
    attachmentsService.saveUploads.mockResolvedValue([PREPARED_PHOTO]);
    chatRepository.addMessageByUserId.mockRejectedValue(new Error('boom'));

    await expect(
      service.sendMessage(USER_ID, DIALOG_ID, { clientId: CLIENT_ID }, {
        photo: PHOTO,
        files: [],
      }),
    ).rejects.toThrow('boom');

    expect(attachmentsService.remove).toHaveBeenCalledWith([
      PREPARED_PHOTO.storageKey,
    ]);
  });

  it('убирает файлы, если диалог исчез во время отправки', async () => {
    attachmentsService.saveUploads.mockResolvedValue([PREPARED_PHOTO]);
    chatRepository.addMessageByUserId.mockResolvedValue(null);

    await expect(
      service.sendMessage(USER_ID, DIALOG_ID, { clientId: CLIENT_ID }, {
        photo: PHOTO,
        files: [],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(attachmentsService.remove).toHaveBeenCalledWith([
      PREPARED_PHOTO.storageKey,
    ]);
  });

  it('убирает файлы, если повтор обогнал запись', async () => {
    attachmentsService.saveUploads.mockResolvedValue([PREPARED_PHOTO]);
    chatRepository.addMessageByUserId.mockResolvedValue({
      message: STORED_MESSAGE,
      replayed: true,
    });

    await expect(
      service.sendMessage(USER_ID, DIALOG_ID, { clientId: CLIENT_ID }, {
        photo: PHOTO,
        files: [],
      }),
    ).resolves.toMatchObject({ replayed: true });

    expect(attachmentsService.remove).toHaveBeenCalledWith([
      PREPARED_PHOTO.storageKey,
    ]);
  });

  it('отвечает 404, когда отправлять некуда', async () => {
    chatRepository.findDialogByUserId.mockResolvedValue(null);

    await expect(
      service.sendMessage(USER_ID, DIALOG_ID, { text: 'Текст', clientId: CLIENT_ID }, {
        files: [],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('отдаёт поток вложения только владельцу', async () => {
    chatRepository.findAttachmentByUserId.mockResolvedValue({
      fileName: 'photo.png',
      mimeType: 'image/png',
      size: 1024,
      kind: 'PHOTO',
      storageKey: PREPARED_PHOTO.storageKey,
    });

    await expect(
      service.openAttachment(USER_ID, ATTACHMENT_ID),
    ).resolves.toEqual({
      attachment: expect.objectContaining({ fileName: 'photo.png' }),
      stream,
    });

    chatRepository.findAttachmentByUserId.mockResolvedValue(null);
    await expect(
      service.openAttachment(USER_ID, ATTACHMENT_ID),
    ).rejects.toMatchObject({
      status: 404,
      message: 'Вложение не найдено!',
    });
  });

  it('отвечает 404, когда файла нет на диске', async () => {
    chatRepository.findAttachmentByUserId.mockResolvedValue({
      fileName: 'photo.png',
      mimeType: 'image/png',
      size: 1024,
      kind: 'PHOTO',
      storageKey: PREPARED_PHOTO.storageKey,
    });
    attachmentsService.exists.mockResolvedValue(false);

    await expect(
      service.openAttachment(USER_ID, ATTACHMENT_ID),
    ).rejects.toMatchObject({ status: 404, message: 'Файл не найден!' });
  });
});
