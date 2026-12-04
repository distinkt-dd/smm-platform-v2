import { ServiceUnavailableException } from '@nestjs/common';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { StorageService } from '../storage/storage.service.js';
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
      {} as StorageService,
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

  it.each([
    ['sendPhoto', ['one']],
    ['sendMediaGroup', ['one', 'two']],
  ] as const)(
    'sends selected files and a caption with %s',
    async (method, ids) => {
      const findMany = vi.fn().mockResolvedValue(
        [...ids].reverse().map((id) => ({
          id,
          storageKey: id,
          fileName: `${id}.png`,
          mimeType: 'image/png',
        })),
      );
      const db = {
        attachment: { findMany },
        telegramPublication: {
          findFirst: vi.fn().mockResolvedValue(null),
          createMany: vi.fn().mockResolvedValue({ count: 1 }),
          update: vi.fn(({ data }) => data),
        },
      };
      const telegram = new TelegramProvider();
      const send = vi
        .spyOn(telegram, 'call')
        .mockResolvedValue(
          ids.length === 1
            ? { message_id: 7 }
            : [{ message_id: 7 }, { message_id: 8 }],
        );
      const storage = { pathOf: () => fileURLToPath(import.meta.url) };
      const service = new TelegramService(
        db as unknown as PrismaService,
        telegram,
        storage as StorageService,
      );
      vi.spyOn(service, 'check').mockResolvedValue({
        configured: true,
        connection: null,
        pending: null,
      });
      await expect(
        service.publish(userId, publicationId, chatId, 'Текст', 'dialog', [
          ...ids,
        ]),
      ).resolves.toEqual({ status: 'PUBLISHED', messageId: '7' });
      expect(findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: { in: ids },
            kind: 'PHOTO',
            message: { dialogId: 'dialog', dialog: { userId } },
          },
        }),
      );
      const [calledMethod, form] = send.mock.calls[0];
      expect(calledMethod).toBe(method);
      expect(form).toBeInstanceOf(FormData);
      const multipart = form as FormData;
      if (ids.length === 1) {
        expect((multipart.get('photo') as File).name).toBe('one.png');
        expect(multipart.get('caption')).toBe('Текст');
      } else {
        expect((multipart.get('photo0') as File).name).toBe('one.png');
        expect((multipart.get('photo1') as File).name).toBe('two.png');
        expect(JSON.parse(String(multipart.get('media')))).toEqual([
          { type: 'photo', media: 'attach://photo0', caption: 'Текст' },
          { type: 'photo', media: 'attach://photo1' },
        ]);
      }
    },
  );
});
