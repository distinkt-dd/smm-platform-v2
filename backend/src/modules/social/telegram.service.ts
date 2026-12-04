import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { openAsBlob } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../storage/storage.service.js';
import {
  TelegramProvider,
  TelegramRejected,
  type TelegramUpdate,
} from './telegram.provider.js';

const hash = (value: string) =>
  createHash('sha256').update(value).digest('hex');
const denied =
  'Проверьте, что вы и бот — администраторы чата, а бот может публиковать.';

const administratorRights = (channel: boolean) => ({
  is_anonymous: false,
  can_manage_chat: true,
  can_delete_messages: false,
  can_manage_video_chats: false,
  can_restrict_members: false,
  can_promote_members: false,
  can_change_info: false,
  can_invite_users: false,
  can_post_stories: false,
  can_edit_stories: false,
  can_delete_stories: false,
  ...(channel ? { can_post_messages: true } : {}),
});

@Injectable()
export class TelegramService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramService.name);
  private running = false;

  constructor(
    private readonly db: PrismaService,
    private readonly telegram: TelegramProvider,
    private readonly storage: StorageService,
  ) {}

  onModuleInit() {
    if (!this.telegram.configured) return;
    this.running = true;
    void this.poll();
  }

  onModuleDestroy() {
    this.running = false;
  }

  async status(userId: string) {
    const [connection, attempt] = await Promise.all([
      this.db.telegramConnection.findUnique({
        where: { userId },
        select: { chatId: true, title: true, kind: true },
      }),
      this.db.telegramAttempt.findFirst({
        where: { userId, expiresAt: { gt: new Date() } },
      }),
    ]);
    const pending = attempt && {
      chatId: attempt.chatId,
      title: attempt.title,
      kind: attempt.kind,
      error: attempt.error,
    };
    return { configured: this.telegram.configured, connection, pending };
  }

  async start(userId: string) {
    const bot = await this.telegram.bot();
    const code = randomBytes(24).toString('base64url');
    const data = {
      codeHash: hash(code),
      expiresAt: new Date(Date.now() + 600_000),
    };
    await this.db.telegramAttempt.upsert({
      where: { userId },
      create: { userId, ...data },
      update: {
        ...data,
        id: { set: await this.nextRequestId() },
        telegramUserId: null,
        chatId: null,
        title: null,
        kind: null,
        error: null,
      },
    });
    return { url: `https://t.me/${bot.username}?start=${code}` };
  }

  private async nextRequestId() {
    const [sequence] = await this.db.$queryRaw<
      { id: number }[]
    >`SELECT nextval(pg_get_serial_sequence('telegram_attempts', 'id'))::int AS id`;
    return sequence.id;
  }

  async confirm(userId: string, chatId: string) {
    const attempt = await this.db.telegramAttempt.findFirst({
      where: { userId, chatId, expiresAt: { gt: new Date() } },
    });
    if (!attempt?.telegramUserId)
      throw new ConflictException('Выберите чат заново.');
    const telegramUserId = attempt.telegramUserId;
    const chat = await this.verify(chatId, telegramUserId);
    await this.db.$transaction(async (tx) => {
      const consumed = await tx.telegramAttempt.deleteMany({
        where: {
          userId,
          id: attempt.id,
          chatId,
          expiresAt: { gt: new Date() },
        },
      });
      if (!consumed.count) throw new ConflictException('Выберите чат заново.');
      await tx.telegramConnection.upsert({
        where: { userId },
        create: { userId, telegramUserId, ...chat },
        update: { telegramUserId, ...chat },
      });
    });
    return this.status(userId);
  }

  async disconnect(userId: string) {
    await this.db.$transaction([
      this.db.telegramAttempt.deleteMany({ where: { userId } }),
      this.db.telegramConnection.deleteMany({ where: { userId } }),
    ]);
    return this.status(userId);
  }

  private async verify(chatId: string, telegramUserId: string) {
    try {
      return await this.telegram.destination(chatId, telegramUserId);
    } catch (error) {
      if (error instanceof TelegramRejected)
        throw new BadRequestException(denied);
      throw error;
    }
  }

  async check(userId: string, chatId: string) {
    const connection = await this.db.telegramConnection.findUnique({
      where: { userId },
    });
    if (!connection || connection.chatId !== chatId)
      throw new ConflictException('Подключение изменилось. Обновите профиль.');
    await this.verify(chatId, connection.telegramUserId);
    return this.status(userId);
  }

  async publish(
    userId: string,
    id: string,
    chatId: string,
    text: string,
    dialogId?: string,
    photoIds: string[] = [],
  ) {
    const existing = await this.db.telegramPublication.findFirst({
      where: { id, userId, chatId },
      select: { status: true, messageId: true },
    });
    if (existing) return existing;
    await this.check(userId, chatId);
    const media = photoIds.length
      ? await this.prepareMedia(userId, chatId, text, dialogId, photoIds)
      : null;
    const reserved = await this.db.telegramPublication.createMany({
      data: { id, userId, chatId, status: 'UNKNOWN' },
      skipDuplicates: true,
    });
    if (!reserved.count) {
      const prior = await this.db.telegramPublication.findFirst({
        where: { id, userId, chatId },
        select: { status: true, messageId: true },
      });
      if (!prior)
        throw new ConflictException('Создайте новую попытку публикации.');
      return prior;
    }
    let status = 'UNKNOWN';
    let messageId: string | null = null;
    try {
      type Message = { message_id: number };
      const message = media
        ? photoIds.length === 1
          ? await this.telegram.call<Message>('sendPhoto', media, 60_000)
          : (
              await this.telegram.call<Message[]>(
                'sendMediaGroup',
                media,
                60_000,
              )
            )[0]
        : await this.telegram.call<Message>('sendMessage', {
            chat_id: chatId,
            text,
          });
      if (Number.isInteger(message?.message_id)) {
        status = 'PUBLISHED';
        messageId = String(message.message_id);
      }
    } catch (error) {
      if (error instanceof TelegramRejected) status = 'REJECTED';
    }
    return this.db.telegramPublication.update({
      where: { id },
      data: { status, messageId },
      select: { status: true, messageId: true },
    });
  }

  async publicationPhotos(
    userId: string,
    text: string,
    dialogId: string | undefined,
    photoIds: string[],
  ) {
    if (!dialogId || Array.from(text).length > 1024) {
      throw new BadRequestException(
        'Для публикации фото нужен диалог и подпись до 1024 символов.',
      );
    }
    const photos = await this.db.attachment.findMany({
      where: {
        id: { in: photoIds },
        kind: 'PHOTO',
        message: { dialogId, dialog: { userId } },
      },
      select: { id: true, storageKey: true, mimeType: true, fileName: true },
    });
    if (photos.length !== photoIds.length) {
      throw new BadRequestException(
        'Одно или несколько фото недоступны в этом диалоге.',
      );
    }
    return photos;
  }

  private async prepareMedia(
    userId: string,
    chatId: string,
    text: string,
    dialogId: string | undefined,
    photoIds: string[],
  ) {
    const photos = await this.publicationPhotos(userId, text, dialogId, photoIds);
    const byId = new Map(photos.map((photo) => [photo.id, photo]));
    const form = new FormData();
    form.set('chat_id', chatId);
    const media = [];
    for (const [index, id] of photoIds.entries()) {
      const photo = byId.get(id)!;
      const name = photoIds.length === 1 ? 'photo' : `photo${index}`;
      try {
        const file = await openAsBlob(this.storage.pathOf(photo.storageKey), {
          type: photo.mimeType,
        });
        form.set(name, file, photo.fileName);
      } catch {
        throw new BadRequestException(
          'Файл фото недоступен. Проверьте вложения диалога.',
        );
      }
      media.push({
        type: 'photo',
        media: `attach://${name}`,
        ...(index === 0 ? { caption: text } : {}),
      });
    }
    if (photoIds.length === 1) form.set('caption', text);
    else form.set('media', JSON.stringify(media));
    return form;
  }

  private async poll() {
    let offset: number | undefined;
    while (this.running) {
      try {
        const updates = await this.telegram.call<TelegramUpdate[]>(
          'getUpdates',
          {
            offset,
            timeout: 20,
            allowed_updates: ['message'],
          },
          25_000,
        );
        for (const update of updates) {
          if (!this.running) return;
          try {
            await this.handleUpdate(update);
          } catch {
            this.logger.warn('Не удалось обработать входящее событие Telegram');
          }
          offset = update.update_id + 1;
        }
      } catch {
        if (this.running)
          this.logger.warn('Не удалось получить события Telegram');
        await delay(5000, undefined, { ref: false });
      }
    }
  }

  private async handleUpdate({ message }: TelegramUpdate) {
    if (message?.chat.type !== 'private' || !message.from) return;
    const telegramUserId = String(message.from.id);
    const code = /^\/start ([A-Za-z0-9_-]{32})$/.exec(message.text ?? '')?.[1];
    if (code) {
      const attempt = await this.db.telegramAttempt.findUnique({
        where: { codeHash: hash(code) },
      });
      if (!attempt) return;
      const bound = await this.db.telegramAttempt.updateMany({
        where: {
          id: attempt.id,
          expiresAt: { gt: new Date() },
          OR: [{ telegramUserId: null }, { telegramUserId }],
        },
        data: { telegramUserId },
      });
      if (!bound.count) return;
      const button = (text: string, channel: boolean) => ({
        text,
        request_chat: {
          request_id: channel ? attempt.id : -attempt.id,
          chat_is_channel: channel,
          user_administrator_rights: administratorRights(channel),
          bot_administrator_rights: administratorRights(channel),
        },
      });
      await this.telegram.call('sendMessage', {
        chat_id: message.chat.id,
        text: 'Выберите чат. Затем вернитесь в профиль SMM Platform и подтвердите подключение.',
        reply_markup: {
          keyboard: [
            [button('Выбрать канал', true)],
            [button('Выбрать группу', false)],
          ],
          resize_keyboard: true,
          one_time_keyboard: true,
        },
      });
      return;
    }
    const selection = message.chat_shared;
    if (!selection) return;
    const where = {
      id: Math.abs(selection.request_id),
      telegramUserId,
      expiresAt: { gt: new Date() },
    };
    const attempt = await this.db.telegramAttempt.findFirst({ where });
    if (!attempt) return;
    try {
      const chat = await this.telegram.destination(
        String(selection.chat_id),
        telegramUserId,
      );
      await this.db.telegramAttempt.updateMany({
        where,
        data: { ...chat, error: null },
      });
    } catch (error) {
      await this.db.telegramAttempt.updateMany({
        where,
        data: {
          chatId: null,
          title: null,
          kind: null,
          error:
            error instanceof TelegramRejected
              ? denied
              : 'Telegram временно недоступен. Выберите чат ещё раз.',
        },
      });
    }
  }
}
