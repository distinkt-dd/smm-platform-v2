import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { PublishDto } from './telegram.controller.js';
import { TelegramService } from './telegram.service.js';

const pollInterval = 5_000;
const claimDuration = 15 * 60_000;
const calendarFields = {
  id: true,
  scheduledAt: true,
  destination: true,
  text: true,
  status: true,
} as const;

@Injectable()
export class ScheduledPublicationService
  implements OnModuleInit, OnModuleDestroy
{
  private timer?: ReturnType<typeof setInterval>;
  private running = false;
  private readonly logger = new Logger(ScheduledPublicationService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly telegram: TelegramService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.publishDue(), pollInterval);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  list(userId: string, from: Date, to: Date) {
    const duration = to.getTime() - from.getTime();
    if (!(duration > 0 && duration <= 32 * 86_400_000)) {
      throw new BadRequestException('Выберите период не длиннее месяца.');
    }

    return this.db.scheduledPublication.findMany({
      where: { userId, scheduledAt: { gte: from, lt: to } },
      orderBy: [{ scheduledAt: 'asc' }, { id: 'asc' }],
      select: calendarFields,
    });
  }

  async create(userId: string, dto: PublishDto, scheduledAt: Date) {
    const existing = await this.db.scheduledPublication.findFirst({
      where: { id: dto.id, userId },
      select: calendarFields,
    });
    if (existing) return existing;

    const text = dto.text.trim();
    if (!text || !(scheduledAt.getTime() > Date.now())) {
      throw new BadRequestException(
        'Введите текст и выберите время в будущем.',
      );
    }

    const connection = await this.db.telegramConnection.findUnique({
      where: { userId },
    });
    if (!connection || connection.chatId !== dto.chatId) {
      throw new ConflictException('Подключение изменилось. Обновите профиль.');
    }
    const photoIds = dto.photoIds ?? [];
    if (photoIds.length) {
      await this.telegram.publicationPhotos(
        userId,
        text,
        dto.dialogId,
        photoIds,
      );
    }

    await this.db.scheduledPublication.createMany({
      data: {
        id: dto.id,
        userId,
        chatId: connection.chatId,
        destination: connection.title,
        text,
        scheduledAt,
        dialogId: dto.dialogId,
        photoIds,
      },
      skipDuplicates: true,
    });

    const publication = await this.db.scheduledPublication.findFirst({
      where: { id: dto.id, userId },
      select: calendarFields,
    });
    if (!publication)
      throw new ConflictException('Создайте новую попытку планирования.');
    return publication;
  }

  async cancel(userId: string, id: string) {
    const changed = await this.db.scheduledPublication.updateMany({
      where: { id, userId, status: 'SCHEDULED' },
      data: { status: 'CANCELLED' },
    });
    if (!changed.count)
      throw new ConflictException('Публикацию уже нельзя отменить.');
    return { status: 'CANCELLED' };
  }

  async publishDue(now = new Date()) {
    if (this.running) return;
    this.running = true;
    try {
      const due = {
        scheduledAt: { lte: now },
        OR: [
          { status: 'SCHEDULED' },
          {
            status: 'SENDING',
            claimedAt: { lte: new Date(now.getTime() - claimDuration) },
          },
        ],
      };
      const jobs = await this.db.scheduledPublication.findMany({
        where: due,
        orderBy: [{ scheduledAt: 'asc' }, { id: 'asc' }],
        take: 10,
      });
      // Claim each job as it starts, so earlier uploads cannot consume another job's lease.
      for (const job of jobs) {
        const claimedAt = new Date();
        const claimed = await this.db.scheduledPublication.updateMany({
          where: { id: job.id, ...due },
          data: { status: 'SENDING', claimedAt },
        });
        if (!claimed.count) continue;

        let status: string;
        try {
          const result = await this.telegram.publish(
            job.userId,
            job.id,
            job.chatId,
            job.text,
            job.dialogId ?? undefined,
            job.photoIds,
          );
          status = result.status;
        } catch (error) {
          if (!(error instanceof HttpException) || error.getStatus() >= 500) {
            this.logger.warn(
              'Запланированная публикация будет проверена после истечения блокировки.',
            );
            continue;
          }
          status = 'REJECTED';
        }

        await this.db.scheduledPublication.updateMany({
          where: { id: job.id, status: 'SENDING', claimedAt },
          data: { status, claimedAt: null },
        });
      }
    } catch {
      this.logger.warn('Не удалось обработать очередь публикаций.');
    } finally {
      this.running = false;
    }
  }
}
