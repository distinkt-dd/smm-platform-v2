import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  AttachmentDownload,
  CreateDialogInput,
  DialogSummary,
  PreparedAttachment,
  StoredMessage,
  StoredMessageResult,
  UpdateDialogInput,
} from '../types/chat.js';

/**
 * Наружу отдаём только эти поля. `user_id` — внутренняя связь, `storage_key`
 * нужен только серверу для выдачи файла.
 */
const DIALOG_PUBLIC_SELECT = {
  id: true,
  title: true,
  description: true,
  workType: true,
  createdAt: true,
  updatedAt: true,
};

const ATTACHMENT_PUBLIC_SELECT = {
  id: true,
  kind: true,
  fileName: true,
  mimeType: true,
  size: true,
};

const MESSAGE_PUBLIC_SELECT = {
  id: true,
  role: true,
  text: true,
  postGeneration: true,
  createdAt: true,
  attachments: {
    // Фото идут перед файлами: в ленте превью стоит первым, а вложения
    // одной вставки имеют одинаковую `createdAt`.
    select: ATTACHMENT_PUBLIC_SELECT,
    orderBy: [
      { kind: 'asc' as const },
      { createdAt: 'asc' as const },
      { id: 'asc' as const },
    ],
  },
};

/**
 * Работа с диалогами, сообщениями и вложениями в базе. Репозиторий не бросает
 * HTTP-исключений: отказ сообщается через `null`, а `404` из него делает
 * сервис. Проверка владельца встроена в `where`, поэтому чужая запись для
 * репозитория выглядит как отсутствующая.
 */
@Injectable()
export class ChatRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async createDialog(
    userId: string,
    data: CreateDialogInput,
  ): Promise<DialogSummary> {
    return await this.prismaService.dialog.create({
      data: { userId, ...data },
      select: DIALOG_PUBLIC_SELECT,
    });
  }

  /** `null` — диалога нет или он принадлежит другому пользователю. */
  async findDialogByUserId(
    userId: string,
    dialogId: string,
  ): Promise<DialogSummary | null> {
    return await this.prismaService.dialog.findFirst({
      where: { id: dialogId, userId },
      select: DIALOG_PUBLIC_SELECT,
    });
  }

  /**
   * Изменяет диалог владельца. `null` — записи нет или она чужая; `updatedAt`
   * двигается автоматически при изменении полей.
   */
  async updateDialogByUserId(
    userId: string,
    dialogId: string,
    data: UpdateDialogInput,
  ): Promise<DialogSummary | null> {
    const { count } = await this.prismaService.dialog.updateMany({
      where: { id: dialogId, userId },
      data,
    });

    if (count === 0) {
      return null;
    }

    return await this.findDialogByUserId(userId, dialogId);
  }

  /**
   * Удаляет диалог владельца и возвращает ключи его файлов, чтобы сервис убрал
   * их с диска. `null` — диалога нет или он чужой.
   */
  async deleteDialogByUserId(
    userId: string,
    dialogId: string,
  ): Promise<string[] | null> {
    const dialog = await this.prismaService.dialog.findFirst({
      where: { id: dialogId, userId },
      select: {
        messages: {
          select: { attachments: { select: { storageKey: true } } },
        },
      },
    });

    if (!dialog) {
      return null;
    }

    await this.prismaService.dialog.delete({ where: { id: dialogId } });

    return dialog.messages.flatMap((message) =>
      message.attachments.map((attachment) => attachment.storageKey),
    );
  }

  /** Диалоги владельца: последний изменённый первым. */
  async findDialogsByUserId(userId: string): Promise<DialogSummary[]> {
    return await this.prismaService.dialog.findMany({
      where: { userId },
      select: DIALOG_PUBLIC_SELECT,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
    });
  }

  /**
   * История диалога по возрастанию времени. `createdAt` может совпасть у двух
   * сообщений, поэтому порядок дополняется `id`: между чтениями он не меняется.
   * `null` — диалога нет или он принадлежит другому пользователю.
   */
  async findMessagesByUserId(
    userId: string,
    dialogId: string,
  ): Promise<StoredMessage[] | null> {
    const dialog = await this.prismaService.dialog.findFirst({
      where: { id: dialogId, userId },
      select: {
        messages: {
          select: MESSAGE_PUBLIC_SELECT,
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
      },
    });

    return dialog ? dialog.messages : null;
  }

  async updateUserMessage(
    userId: string,
    dialogId: string,
    messageId: string,
    text: string,
  ): Promise<StoredMessage | null> {
    try {
      return await this.prismaService.message.update({
        where: { id: messageId, dialogId, role: 'USER', dialog: { userId } },
        data: { text },
        select: MESSAGE_PUBLIC_SELECT,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return null;
      }

      throw error;
    }
  }

  /** `null` — сообщения с таким `clientId` у диалога нет. */
  async findMessageByDialogAndClientId(
    dialogId: string,
    clientId: string,
  ): Promise<StoredMessage | null> {
    return await this.prismaService.message.findUnique({
      where: { dialogId_clientId: { dialogId, clientId } },
      select: MESSAGE_PUBLIC_SELECT,
    });
  }

  /**
   * Добавляет сообщение с вложениями в диалог владельца и двигает время
   * активности. `null` — диалога нет или он чужой. Повтор с тем же
   * `clientId` возвращает уже сохранённое сообщение и ничего не создаёт.
   */
  async addMessageByUserId(
    userId: string,
    dialogId: string,
    text: string,
    clientId: string,
    attachments: PreparedAttachment[],
  ): Promise<StoredMessageResult | null> {
    const dialog = await this.prismaService.dialog.findFirst({
      where: { id: dialogId, userId },
      select: { id: true },
    });

    if (!dialog) {
      return null;
    }

    const existing = await this.findMessageByDialogAndClientId(
      dialogId,
      clientId,
    );

    if (existing) {
      return { message: existing, replayed: true };
    }

    try {
      const message = await this.prismaService.$transaction(async (tx) => {
        const created = await tx.message.create({
          data: { dialogId, clientId, role: 'USER', text },
          select: { id: true },
        });

        if (attachments.length > 0) {
          await tx.attachment.createMany({
            data: attachments.map((attachment) => ({
              id: attachment.id,
              messageId: created.id,
              kind: attachment.kind,
              fileName: attachment.fileName,
              mimeType: attachment.mimeType,
              size: attachment.size,
              storageKey: attachment.storageKey,
            })),
          });
        }

        // Время активности диалога определяет порядок в списке задач.
        await tx.dialog.update({
          where: { id: dialogId },
          data: { updatedAt: new Date() },
        });

        return await tx.message.findUniqueOrThrow({
          where: { id: created.id },
          select: MESSAGE_PUBLIC_SELECT,
        });
      });

      return { message, replayed: false };
    } catch (error) {
      // Параллельный повтор мог успеть записать сообщение первым: отдаём
      // сохранённое, как и в предварительной проверке.
      if (this.isUniqueViolation(error)) {
        const raced = await this.findMessageByDialogAndClientId(
          dialogId,
          clientId,
        );

        if (raced) {
          return { message: raced, replayed: true };
        }
      }

      throw error;
    }
  }

  /** Сколько фото-референсов и файлов уже приложено к диалогу. */
  async countAttachmentsByDialogId(
    dialogId: string,
  ): Promise<{ photos: number; files: number }> {
    const rows = await this.prismaService.attachment.groupBy({
      by: ['kind'],
      where: { message: { dialogId } },
      _count: { _all: true },
    });

    const countOf = (kind: string) =>
      rows.find((row) => row.kind === kind)?._count._all ?? 0;

    return { photos: countOf('PHOTO'), files: countOf('FILE') };
  }

  /** `null` — вложения нет или диалог принадлежит другому пользователю. */
  async findAttachmentByUserId(
    userId: string,
    attachmentId: string,
  ): Promise<AttachmentDownload | null> {
    return await this.prismaService.attachment.findFirst({
      where: { id: attachmentId, message: { dialog: { userId } } },
      select: {
        fileName: true,
        mimeType: true,
        size: true,
        kind: true,
        storageKey: true,
      },
    });
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
