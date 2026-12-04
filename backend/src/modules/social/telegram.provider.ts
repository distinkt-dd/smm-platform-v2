import { Injectable, ServiceUnavailableException } from '@nestjs/common';

export class TelegramRejected extends Error {}

export type TelegramChat = {
  id: number;
  type: string;
  title?: string;
  username?: string;
  permissions?: { can_send_messages?: boolean };
};

type Member = {
  status: string;
  can_post_messages?: boolean;
  can_send_messages?: boolean;
  is_member?: boolean;
};

export type TelegramUpdate = {
  update_id: number;
  message?: {
    chat: { id: number; type: string };
    from?: { id: number };
    text?: string;
    chat_shared?: { request_id: number; chat_id: number };
  };
};

@Injectable()
export class TelegramProvider {
  private readonly token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  private identity?: { id: number; username: string };

  get configured() {
    return Boolean(this.token);
  }

  async call<T>(method: string, body: object = {}, timeout = 8000): Promise<T> {
    if (!this.token)
      throw new ServiceUnavailableException('Бот Telegram не настроен.');
    try {
      const response = await fetch(
        `https://api.telegram.org/bot${this.token}/${method}`,
        {
          method: 'POST',
          headers:
            body instanceof FormData
              ? undefined
              : { 'Content-Type': 'application/json' },
          body: body instanceof FormData ? body : JSON.stringify(body),
          signal: AbortSignal.timeout(timeout),
        },
      );
      const result = (await response.json()) as { ok?: boolean; result?: T };
      if (response.status < 500 && result.ok === false)
        throw new TelegramRejected();
      if (response.ok && result.ok && result.result !== undefined)
        return result.result;
    } catch (error) {
      if (error instanceof TelegramRejected) throw error;
    }
    throw new ServiceUnavailableException(
      'Telegram не подтвердил результат запроса.',
    );
  }

  async bot() {
    this.identity ??= await this.call<{ id: number; username: string }>(
      'getMe',
    );
    return this.identity;
  }

  async destination(chatId: string, userId: string) {
    const bot = await this.bot();
    const [chat, botMember, user] = await Promise.all([
      this.call<TelegramChat>('getChat', { chat_id: chatId }),
      this.call<Member>('getChatMember', { chat_id: chatId, user_id: bot.id }),
      this.call<Member>('getChatMember', {
        chat_id: chatId,
        user_id: Number(userId),
      }),
    ]);
    const supported = ['channel', 'group', 'supergroup'].includes(chat.type);
    const userAdmin = ['creator', 'administrator'].includes(user.status);
    const botAdmin = ['creator', 'administrator'].includes(botMember.status);
    const canPost =
      chat.type === 'channel' ? botMember.can_post_messages : botAdmin;
    if (!supported || !userAdmin || !botAdmin || !canPost)
      throw new TelegramRejected();
    return { chatId, title: chat.title || chatId, kind: chat.type };
  }
}
