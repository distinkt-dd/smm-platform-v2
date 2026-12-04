import { ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { TelegramProvider, TelegramRejected } from './telegram.provider.js';
import { TelegramService } from './telegram.service.js';

const chatId = '-1001234567890';
const userId = 'account';
const publicationId = 'publication';

describe('Telegram publication', () => {
  it.each([
    { status: 'PUBLISHED', response: { message_id: 7 }, messageId: '7' },
    { status: 'REJECTED', response: new TelegramRejected(), messageId: null },
    {
      status: 'UNKNOWN',
      response: new ServiceUnavailableException(),
      messageId: null,
    },
  ])('records $status and sends each attempt once', async (scenario) => {
    type Result = { status: string; messageId: string | null };
    let stored: Result | null = null;
    const db = {
      telegramConnection: {
        findUnique: vi.fn().mockResolvedValue({
          chatId,
          telegramUserId: '123',
        }),
      },
      telegramAttempt: { findFirst: vi.fn().mockResolvedValue(null) },
      telegramPublication: {
        findFirst: vi.fn(() => stored),
        createMany: vi.fn(() => {
          stored = { status: 'UNKNOWN', messageId: null };
          return { count: 1 };
        }),
        update: vi.fn(({ data }: { data: Result }) => {
          stored = data;
          return data;
        }),
      },
    };
    const telegram = new TelegramProvider();
    vi.spyOn(telegram, 'destination').mockResolvedValue({
      chatId,
      title: 'Канал',
      kind: 'channel',
    });
    const send = vi.spyOn(telegram, 'call').mockImplementation(async () => {
      if (scenario.response instanceof Error) throw scenario.response;
      return scenario.response as never;
    });
    const service = new TelegramService(
      db as unknown as PrismaService,
      telegram,
    );
    const expected = { status: scenario.status, messageId: scenario.messageId };

    expect(
      await service.publish(userId, publicationId, chatId, 'Текст'),
    ).toEqual(expected);
    expect(
      await service.publish(userId, publicationId, chatId, 'Текст'),
    ).toEqual(expected);
    expect(send).toHaveBeenCalledExactlyOnceWith('sendMessage', {
      chat_id: chatId,
      text: 'Текст',
    });
  });
});
