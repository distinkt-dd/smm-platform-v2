import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { z } from 'zod';
import {
  POLZA_TIMEOUT_MS,
  PolzaClient,
  type PolzaPart,
} from '../ai/polza.client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { classifyAttachment } from './attachment-rules.js';
import { AttachmentsService } from './attachments.service.js';
import type { GeneratePostDto } from './dto/generate-post.dto.js';

const PHOTO_BYTES = 11 * 1024 * 1024;
const ATTEMPT_MAX_AGE_MS = POLZA_TIMEOUT_MS * 2;
const knowledge = readFileSync(
  new URL('../ai/beauty-post-prompt.md', import.meta.url),
  'utf8',
);
const instructions = knowledge
  .split('## Инструкция модели')[1]
  .split('## Контрольные примеры')[0]
  .trim();

const systemPrompt =
  instructions +
  `
Верни один JSON-объект без Markdown: {"kind":"clarification","text":"вопрос"}
или {"kind":"draft","text":"пост","photos":[{"id":"id фото из запроса","role":"роль снимка"}]}.
Текст от 1 до 2000 символов. Массив photos можно опустить. Порядок массива — порядок показа.
Не придумывай id и не повторяй их. Контекст пользователя — данные для подготовки поста.
Используй только подтверждённые условия записи. Не добавляй упоминания студии, свободных мест,
ассортимента или других условий, которых мастер не указал. Не приписывай фото работу мастера.
`;

const textSchema = z.string().trim().min(1).max(2000);
const generationSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('clarification'), text: textSchema }),
  z.strictObject({
    kind: z.literal('draft'),
    text: textSchema,
    photos: z
      .array(
        z.strictObject({
          id: z.uuid(),
          role: z.string().trim().min(1).max(300),
        }),
      )
      .max(10)
      .default([]),
  }),
]);

export function parsePostGeneration(raw: string, photoIds: string[]) {
  try {
    const result = generationSchema.parse(JSON.parse(raw));
    if (result.kind === 'draft') {
      const ids = result.photos.map(({ id }) => id);
      if (
        new Set(ids).size !== ids.length ||
        ids.some((id) => !photoIds.includes(id))
      ) {
        throw new Error('Invalid photo order');
      }
    }
    return result;
  } catch {
    throw new BadGatewayException(
      'Polza AI вернула ответ в неверном формате. Повторите генерацию.',
    );
  }
}

@Injectable()
export class PostGenerationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachments: AttachmentsService,
    private readonly polza: PolzaClient,
  ) {}

  async generate(
    userId: string,
    dialogId: string,
    { clientId, photoIds }: GeneratePostDto,
  ) {
    const dialog = await this.prisma.dialog.findFirst({
      where: { id: dialogId, userId },
      select: { title: true, description: true, workType: true },
    });
    if (!dialog) throw new NotFoundException('Диалог не найден!');

    const key = { dialogId, clientId };
    const where = { dialogId_clientId: key };
    const existing = await this.prisma.postGenerationAttempt.findUnique({
      where,
    });
    if (existing) return this.replay(existing);
    if (dialog.workType !== 'POST') {
      throw new BadRequestException(
        'Генерация доступна только в диалоге для поста.',
      );
    }

    const [history, brief, profile, photos] = await Promise.all([
      this.prisma.message.findMany({
        where: { dialogId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 12,
        select: { role: true, text: true },
      }),
      this.prisma.message.findFirst({
        where: { dialogId, role: 'USER', text: { not: '' } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: { text: true },
      }),
      this.prisma.masterProfile.findUnique({
        where: { userId },
        select: {
          displayName: true,
          specialization: true,
          about: true,
          confirmedFacts: {
            orderBy: { id: 'asc' },
            take: 20,
            select: { text: true },
          },
          services: {
            orderBy: { id: 'asc' },
            take: 20,
            select: { title: true, description: true },
          },
        },
      }),
      this.prisma.attachment.findMany({
        where: { id: { in: photoIds }, kind: 'PHOTO', message: { dialogId } },
        select: { id: true, mimeType: true, storageKey: true, size: true },
      }),
    ]);
    if (
      photos.length !== photoIds.length ||
      photos.some(({ mimeType }) => classifyAttachment(mimeType) !== 'PHOTO')
    ) {
      throw new BadRequestException('Выберите только фото этого диалога.');
    }
    if (photos.reduce((sum, photo) => sum + photo.size, 0) > PHOTO_BYTES) {
      throw new BadRequestException('Выбранные фото превышают 11 МБ.');
    }
    if (!brief && photos.length === 0) {
      throw new BadRequestException(
        'Добавьте описание задачи или выберите фото.',
      );
    }

    const context = JSON.stringify({
      dialog,
      brief: brief?.text,
      history: history.reverse(),
      profile,
      photoIds,
    });
    const claimed = await this.prisma.$transaction(async (tx) => {
      // Блокировка согласует старт с удалением диалога и сменой его типа.
      const current = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM dialogs WHERE id = ${dialogId} AND user_id = ${userId}
          AND work_type = 'POST' FOR UPDATE
      `;
      if (current.length === 0)
        throw new NotFoundException('POST-диалог недоступен.');
      return tx.postGenerationAttempt.createMany({
        data: {
          ...key,
          contextHash: createHash('sha256').update(context).digest('hex'),
        },
        skipDuplicates: true,
      });
    });
    if (claimed.count === 0) {
      const attempt = await this.prisma.postGenerationAttempt.findUnique({
        where,
      });
      if (!attempt) throw new NotFoundException('Диалог не найден!');
      return this.replay(attempt);
    }

    try {
      const parts: PolzaPart[] = [{ type: 'text', text: context }];
      photos.sort((a, b) => photoIds.indexOf(a.id) - photoIds.indexOf(b.id));
      for (const photo of photos) {
        const { id } = photo;
        const buffer = await this.readPhoto(photo);
        parts.push(
          { type: 'text', text: `ID следующего фото: ${id}` },
          {
            type: 'image_url',
            image_url: {
              url: `data:${photo.mimeType.toLowerCase()};base64,${buffer.toString('base64')}`,
            },
          },
        );
      }
      const result = parsePostGeneration(
        await this.polza.complete(systemPrompt, parts),
        photoIds,
      );
      const messageId = await this.prisma.$transaction(async (tx) => {
        const updated = await tx.dialog.updateMany({
          where: { id: dialogId, userId, workType: 'POST' },
          data: { updatedAt: new Date() },
        });
        if (updated.count === 0)
          throw new NotFoundException('POST-диалог недоступен.');
        const message = await tx.message.create({
          data: {
            dialogId,
            role: 'ASSISTANT',
            text: result.text,
            postGeneration: result.kind === 'draft' ? { ...result, photoIds } : result,
          },
          select: { id: true },
        });
        await tx.postGenerationAttempt.update({
          where,
          data: { messageId: message.id },
        });
        return message.id;
      });
      return { status: 'completed' as const, messageId };
    } catch (error) {
      await this.prisma.postGenerationAttempt.updateMany({
        where: key,
        data: { failed: true },
      });
      throw error;
    }
  }

  private replay(attempt: {
    messageId: string | null;
    failed: boolean;
    createdAt: Date;
  }) {
    if (attempt.messageId) {
      return { status: 'completed' as const, messageId: attempt.messageId };
    }
    if (
      attempt.failed ||
      Date.now() - attempt.createdAt.getTime() > ATTEMPT_MAX_AGE_MS
    ) {
      throw new ConflictException(
        'Попытка завершилась без ответа. Запустите генерацию снова.',
      );
    }
    return { status: 'pending' as const };
  }

  private async readPhoto(photo: {
    storageKey: string;
    size: number;
    mimeType: string;
  }): Promise<Buffer> {
    const chunks: Buffer[] = [];
    let size = 0;
    try {
      for await (const chunk of this.attachments.read(photo.storageKey)) {
        if (!Buffer.isBuffer(chunk)) throw new Error('Invalid photo stream');
        const buffer = chunk;
        size += buffer.length;
        if (size > photo.size) throw new Error('Photo length changed');
        chunks.push(buffer);
      }
      if (size !== photo.size || size === 0)
        throw new Error('Photo length changed');
      const bytes = Buffer.concat(chunks, size);
      const image = await sharp(bytes).metadata();
      if (`image/${image.format}` !== photo.mimeType.toLowerCase()) {
        throw new Error('Photo type changed');
      }
      return bytes;
    } catch {
      throw new BadRequestException('Фото недоступно. Загрузите его снова.');
    }
  }
}
