import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  ChatMessage,
  CreateDialogResult,
  CreateMessageResult,
  CreatedDialog,
  DialogSummary,
} from '../types/chat.js';

/**
 * Наружу отдаём только эти поля. `user_id` — внутренняя связь, `client_id`
 * служит для защиты от повторной записи и клиенту не нужен.
 */
const DIALOG_PUBLIC_SELECT = {
  id: true,
  title: true,
  createdAt: true,
  updatedAt: true,
};

const MESSAGE_PUBLIC_SELECT = {
  id: true,
  role: true,
  text: true,
  createdAt: true,
};

/**
 * Работа с диалогами и сообщениями в базе. Репозиторий не бросает
 * HTTP-исключений: отказ сообщается через `null`, а `404` из него делает
 * сервис. Проверка владельца встроена в `where`, поэтому чужая запись для
 * репозитория выглядит как отсутствующая.
 */
@Injectable()
export class ChatRepository {
  constructor(private readonly prismaService: PrismaService) {}

  /**
   * Находит диалог пользователя по `clientId` вместе с первым сообщением.
   * Это повтор запроса на создание: диалог уже сохранён, второй создавать
   * нельзя. `null` — повтора не было.
   */
  async findDialogByUserAndClientId(
    userId: string,
    clientId: string,
  ): Promise<CreatedDialog | null> {
    const dialog = await this.prismaService.dialog.findUnique({
      where: { userId_clientId: { userId, clientId } },
      select: {
        ...DIALOG_PUBLIC_SELECT,
        messages: {
          select: MESSAGE_PUBLIC_SELECT,
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: 1,
        },
      },
    });

    if (!dialog) {
      return null;
    }

    const { messages, ...summary } = dialog;
    const [message] = messages;

    return message ? { dialog: summary, message } : null;
  }

  /**
   * Создаёт диалог и его первое сообщение одной транзакцией: записи без
   * сообщения не остаётся. Уникальный индекс `(user_id, client_id)` не
   * пропускает повтор; в этом случае возвращаются уже сохранённые записи с
   * `replayed: true`, чтобы HTTP-слой отличил повтор от создания.
   */
  async createDialogWithMessage(
    userId: string,
    title: string,
    text: string,
    clientId: string,
  ): Promise<CreateDialogResult> {
    try {
      const created = await this.prismaService.$transaction(async (tx) => {
        const dialog = await tx.dialog.create({
          data: { userId, clientId, title },
          select: DIALOG_PUBLIC_SELECT,
        });

        const message = await tx.message.create({
          data: { dialogId: dialog.id, clientId, role: 'USER', text },
          select: MESSAGE_PUBLIC_SELECT,
        });

        return { dialog, message };
      });

      return { ...created, replayed: false };
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        const existing = await this.findDialogByUserAndClientId(
          userId,
          clientId,
        );

        if (existing) {
          return { ...existing, replayed: true };
        }
      }

      throw error;
    }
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
  ): Promise<ChatMessage[] | null> {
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

  /**
   * Добавляет сообщение в диалог владельца и двигает время активности диалога.
   * `null` — диалога нет или он чужой. Повтор с тем же `clientId` возвращает
   * уже сохранённое сообщение с `replayed: true` и ничего не создаёт.
   */
  async addMessageByUserId(
    userId: string,
    dialogId: string,
    text: string,
    clientId: string,
  ): Promise<CreateMessageResult | null> {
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
          select: MESSAGE_PUBLIC_SELECT,
        });

        // Время активности диалога определяет порядок в списке задач.
        await tx.dialog.update({
          where: { id: dialogId },
          data: { updatedAt: new Date() },
        });

        return created;
      });

      return { message, replayed: false };
    } catch (error) {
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

  /** `null` — такого сообщения у диалога нет. */
  private async findMessageByDialogAndClientId(
    dialogId: string,
    clientId: string,
  ): Promise<ChatMessage | null> {
    return await this.prismaService.message.findUnique({
      where: { dialogId_clientId: { dialogId, clientId } },
      select: MESSAGE_PUBLIC_SELECT,
    });
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
