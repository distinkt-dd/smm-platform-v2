import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { ReadStream } from 'node:fs';
import {
  ATTACHMENT_LIMITS,
  attachmentKindOf,
} from './attachment-rules.js';
import { AttachmentsService } from './attachments.service.js';
import { CreateDialogDto } from './dto/create-dialog.dto.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { UpdateDialogDto } from './dto/update-dialog.dto.js';
import { ChatRepository } from './repositories/chat.repository.js';
import type {
  AttachmentDownload,
  ChatMessage,
  CreateMessageResult,
  DialogSummary,
  MessageUploads,
  StoredMessage,
  StoredMessageResult,
} from './types/chat.js';

/**
 * Прикладной слой диалогов. Репозиторий сообщает об отказе через `null`, а
 * сервис переводит это в HTTP-ответы: `404` одинаков для чужой, отсутствующей
 * и битой записи, `400` — для нарушения лимитов и пустых изменений.
 */
@Injectable()
export class ChatService {
  constructor(
    private readonly chatRepository: ChatRepository,
    private readonly attachmentsService: AttachmentsService,
  ) {}

  async createDialog(
    userId: string,
    dto: CreateDialogDto,
  ): Promise<DialogSummary> {
    return await this.chatRepository.createDialog(userId, {
      title: dto.title.trim(),
      description: normalizeDescription(dto.description),
      workType: dto.workType,
    });
  }

  /**
   * Изменяет диалог владельца. Пустое тело отклоняется до базы: изменять
   * нечего — это ошибка клиента, а не отсутствующая запись.
   */
  async updateDialog(
    userId: string,
    dialogId: string,
    dto: UpdateDialogDto,
  ): Promise<DialogSummary> {
    if (!Object.values(dto).some((value) => value !== undefined)) {
      throw new BadRequestException(
        'Нужно передать хотя бы одно поле для изменения!',
      );
    }

    const dialog = await this.chatRepository.updateDialogByUserId(
      userId,
      dialogId,
      {
        title: dto.title?.trim(),
        description:
          dto.description === undefined
            ? undefined
            : normalizeDescription(dto.description),
        workType: dto.workType,
      },
    );

    if (!dialog) {
      throw new NotFoundException('Диалог не найден!');
    }

    return dialog;
  }

  /** Удаляет диалог вместе с сообщениями и файлами вложений. */
  async removeDialog(userId: string, dialogId: string): Promise<void> {
    const storageKeys = await this.chatRepository.deleteDialogByUserId(
      userId,
      dialogId,
    );

    if (storageKeys === null) {
      throw new NotFoundException('Диалог не найден!');
    }

    await this.attachmentsService.remove(storageKeys);
  }

  async listDialogs(userId: string): Promise<DialogSummary[]> {
    return await this.chatRepository.findDialogsByUserId(userId);
  }

  async updateMessage(
    userId: string,
    dialogId: string,
    messageId: string,
    text: string,
  ): Promise<ChatMessage> {
    const message = await this.chatRepository.updateUserMessage(
      userId,
      dialogId,
      messageId,
      text,
    );
    if (!message) throw new NotFoundException('Сообщение не найдено!');

    return toChatMessage(message);
  }

  async listMessages(
    userId: string,
    dialogId: string,
  ): Promise<ChatMessage[]> {
    const messages = await this.chatRepository.findMessagesByUserId(
      userId,
      dialogId,
    );

    if (!messages) {
      throw new NotFoundException('Диалог не найден!');
    }

    return messages.map(toChatMessage);
  }

  /**
   * Отправляет сообщение с вложениями. Файлы сохраняются только после проверки
   * лимитов и отсутствия повтора; при ошибке записи в базу они убираются.
   */
  async sendMessage(
    userId: string,
    dialogId: string,
    dto: CreateMessageDto,
    uploads: MessageUploads,
  ): Promise<CreateMessageResult> {
    const text = dto.text?.trim() ?? '';
    const dialog = await this.chatRepository.findDialogByUserId(
      userId,
      dialogId,
    );

    if (!dialog) {
      throw new NotFoundException('Диалог не найден!');
    }

    const existing = await this.chatRepository.findMessageByDialogAndClientId(
      dialogId,
      dto.clientId,
    );

    if (existing) {
      return { message: toChatMessage(existing), replayed: true };
    }

    const files = [
      ...(uploads.photo ? [uploads.photo] : []),
      ...uploads.files,
    ];

    if (text === '' && files.length === 0) {
      throw new BadRequestException('Текст сообщения не должен быть пустым!');
    }

    const photos = files.filter(
      (file) => attachmentKindOf(file) === 'PHOTO',
    ).length;
    const otherFiles = files.length - photos;

    if (photos > ATTACHMENT_LIMITS.photosPerMessage) {
      throw new BadRequestException(
        'К сообщению можно прикрепить только одно фото!',
      );
    }

    if (otherFiles > ATTACHMENT_LIMITS.filesPerMessage) {
      throw new BadRequestException(
        'К сообщению можно прикрепить не больше 3 файлов!',
      );
    }

    const totals =
      files.length > 0
        ? await this.chatRepository.countAttachmentsByDialogId(dialogId)
        : { photos: 0, files: 0 };

    if (totals.photos + photos > ATTACHMENT_LIMITS.photosPerDialog) {
      throw new BadRequestException(
        'В диалоге уже 10 фото-референсов — больше прикрепить нельзя!',
      );
    }

    if (totals.files + otherFiles > ATTACHMENT_LIMITS.filesPerDialog) {
      throw new BadRequestException(
        'В диалоге уже 3 файла — больше прикрепить нельзя!',
      );
    }

    const prepared =
      files.length > 0
        ? await this.attachmentsService.saveUploads(userId, dialogId, files)
        : [];
    const keys = prepared.map((attachment) => attachment.storageKey);

    let result: StoredMessageResult | null;

    try {
      result = await this.chatRepository.addMessageByUserId(
        userId,
        dialogId,
        text,
        dto.clientId,
        prepared,
      );
    } catch (error) {
      await this.attachmentsService.remove(keys);
      throw error;
    }

    if (!result) {
      await this.attachmentsService.remove(keys);
      throw new NotFoundException('Диалог не найден!');
    }

    if (result.replayed) {
      // Гонка с параллельным повтором: сохранено прежнее сообщение, а файлы
      // этой попытки не нужны.
      await this.attachmentsService.remove(keys);
    }

    return { message: toChatMessage(result.message), replayed: result.replayed };
  }

  /** Метаданные и поток файла вложения для защищённой выдачи. */
  async openAttachment(
    userId: string,
    attachmentId: string,
  ): Promise<{ attachment: AttachmentDownload; stream: ReadStream }> {
    const attachment = await this.chatRepository.findAttachmentByUserId(
      userId,
      attachmentId,
    );

    if (!attachment) {
      throw new NotFoundException('Вложение не найдено!');
    }

    if (!(await this.attachmentsService.exists(attachment.storageKey))) {
      throw new NotFoundException('Файл не найден!');
    }

    return {
      attachment,
      stream: this.attachmentsService.read(attachment.storageKey),
    };
  }
}

/** Пустое описание хранится как `null`: очистка поля — осмысленное действие. */
function normalizeDescription(value: string | null | undefined): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  const trimmed = value.trim();

  return trimmed === '' ? null : trimmed;
}

/** Вложение получает относительный путь: адрес API добавляет клиент. */
function toChatMessage(message: StoredMessage): ChatMessage {
  const { postGeneration, ...fields } = message;
  return {
    ...fields,
    ...(postGeneration == null ? {} : { postGeneration }),
    attachments: message.attachments.map((attachment) => ({
      ...attachment,
      url: `/me/attachments/${attachment.id}`,
    })),
  };
}
