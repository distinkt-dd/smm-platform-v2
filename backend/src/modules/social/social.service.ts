import {
  ConflictException,
  Injectable,
  ServiceUnavailableException,
  type OnModuleInit,
  type OnModuleDestroy,
} from '@nestjs/common';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';

import { VkProvider, VkFailure, type VkCredentials } from './vk.provider.js';

export type VkRequestUser = {
  userId: string;
  sessionHash: string;
  browser: string;
};

const hash = (value: string) =>
  createHash('sha256').update(value).digest('hex');
const invalid = () =>
  new ConflictException('Подключение устарело. Начните заново.');

@Injectable()
export class SocialService implements OnModuleInit, OnModuleDestroy {
  private cleanupTimer?: ReturnType<typeof setInterval>;
  onModuleInit() {
    const cleanup = () =>
      this.db.socialAttempt
        .deleteMany({ where: { expiresAt: { lte: new Date() } } })
        .catch(() => undefined);
    void cleanup();
    this.cleanupTimer = setInterval(() => {
      void cleanup();
    }, 60000);
    this.cleanupTimer.unref();
  }
  onModuleDestroy() {
    clearInterval(this.cleanupTimer);
  }
  // Single API-process pilot: serialize refresh rotation and mutations for each owner.
  private readonly locks = new Map<string, Promise<unknown>>();
  constructor(
    private readonly db: PrismaService,
    private readonly vk: VkProvider,
  ) {}
  private async serial<T>(id: string, run: () => Promise<T>): Promise<T> {
    const previous = this.locks.get(id) ?? Promise.resolve();
    const next = previous.catch(() => undefined).then(run);
    this.locks.set(id, next);
    try {
      return await next;
    } finally {
      if (this.locks.get(id) === next) this.locks.delete(id);
    }
  }
  private async slot(userId: string) {
    return this.db.socialConnection.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }
  async status(user: VkRequestUser) {
    const connection = await this.db.socialConnection.findUnique({
      where: { userId: user.userId },
    });
    const pending = await this.db.socialAttempt.findFirst({
      where: {
        userId: user.userId,
        sessionHash: user.sessionHash,
        browserHash: hash(user.browser),
        used: true,
        candidate: { not: null },
        expiresAt: { gt: new Date() },
      },
    });
    return {
      configured: this.vk.configured,
      connection: connection?.vkUserId
        ? {
            vkUserId: connection.vkUserId,
            displayName: connection.displayName,
            url: `https://vk.ru/id${connection.vkUserId}`,
            status: connection.status,
            scopes: connection.scopes,
            expiresAt: connection.expiresAt,
            lastCheckedAt: connection.lastCheckedAt,
          }
        : null,
      pending: pending
        ? {
            id: pending.id,
            displayName: pending.displayName,
            vkUserId: pending.vkUserId,
          }
        : null,
    };
  }
  start(user: VkRequestUser) {
    this.vk.requireConfigured();
    return this.serial(user.userId, async () => {
      const connection = await this.slot(user.userId);
      const state = randomBytes(32).toString('base64url');
      const verifier = randomBytes(48).toString('base64url');
      await this.db.$transaction([
        this.db.socialAttempt.deleteMany({ where: { userId: user.userId } }),
        this.db.socialAttempt.create({
          data: {
            id: randomUUID(),
            userId: user.userId,
            sessionHash: user.sessionHash,
            stateHash: hash(state),
            browserHash: hash(user.browser),
            verifier: this.vk.encrypt(verifier, user.userId),
            expectedVersion: connection.version,
            expiresAt: new Date(Date.now() + 600000),
          },
        }),
      ]);
      return {
        url: this.vk.authorize(
          state,
          createHash('sha256').update(verifier).digest('base64url'),
        ),
      };
    });
  }
  complete(
    user: VkRequestUser,
    input: { state: string; code?: string; deviceId?: string; error?: string },
  ) {
    this.vk.requireConfigured();
    return this.serial(user.userId, async () => {
      const attempt = await this.db.socialAttempt.findUnique({
        where: { stateHash: hash(input.state) },
      });
      if (
        !attempt ||
        attempt.userId !== user.userId ||
        attempt.sessionHash !== user.sessionHash ||
        attempt.browserHash !== hash(user.browser) ||
        attempt.used ||
        attempt.expiresAt <= new Date()
      )
        throw invalid();
      const consumed = await this.db.socialAttempt.updateMany({
        where: { id: attempt.id, used: false },
        data: { used: true, verifier: '' },
      });
      if (consumed.count !== 1) throw invalid();
      if (input.error) return this.status(user);
      if (!input.code || !input.deviceId) throw invalid();
      try {
        const grant = await this.vk.exchange(
          input.code,
          input.deviceId,
          this.vk.decrypt<string>(attempt.verifier, user.userId),
          input.state,
        );
        const identity = await this.vk.identity(grant.credentials.accessToken);
        if (identity.vkUserId !== grant.vkUserId) throw new VkFailure();
        const connection = await this.slot(user.userId);
        if (connection.version !== attempt.expectedVersion) throw invalid();
        // Staging survives the return redirect but never replaces the old credentials without consent.
        await this.db.socialAttempt.update({
          where: { id: attempt.id },
          data: {
            candidate: this.vk.encrypt(grant.credentials, user.userId),
            vkUserId: identity.vkUserId,
            displayName: identity.displayName,
            scopes: grant.scopes,
            tokenExpiresAt: grant.expiresAt,
          },
        });
        return this.status(user);
      } catch (error) {
        if (error instanceof ConflictException) throw error;
        throw new ServiceUnavailableException(
          'Не удалось завершить подключение VK. Попробуйте подключить заново.',
        );
      }
    });
  }
  private async commit(user: VkRequestUser, id: string) {
    await this.db.$transaction(async (tx) => {
      const attempt = await tx.socialAttempt.findUnique({ where: { id } });
      if (
        !attempt ||
        attempt.userId !== user.userId ||
        attempt.sessionHash !== user.sessionHash ||
        attempt.browserHash !== hash(user.browser) ||
        !attempt.candidate ||
        !attempt.vkUserId ||
        attempt.expiresAt <= new Date()
      )
        throw invalid();
      const changed = await tx.socialConnection.updateMany({
        where: { userId: user.userId, version: attempt.expectedVersion },
        data: {
          version: { increment: 1 },
          vkUserId: attempt.vkUserId,
          displayName: attempt.displayName,
          credentials: attempt.candidate,
          scopes: attempt.scopes,
          expiresAt: attempt.tokenExpiresAt,
          status: 'CONNECTED',
          lastCheckedAt: new Date(),
        },
      });
      if (changed.count !== 1) throw invalid();
      await tx.socialAttempt.deleteMany({ where: { userId: user.userId } });
    });
  }
  confirm(user: VkRequestUser, id: string) {
    return this.serial(user.userId, async () => {
      await this.commit(user, id);
      return this.status(user);
    });
  }
  cancel(user: VkRequestUser) {
    return this.serial(user.userId, async () => {
      await this.db.socialAttempt.deleteMany({
        where: {
          userId: user.userId,
          sessionHash: user.sessionHash,
          browserHash: hash(user.browser),
        },
      });
      return this.status(user);
    });
  }
  disconnect(user: VkRequestUser) {
    return this.serial(user.userId, async () => {
      await this.db.$transaction([
        this.db.socialConnection.updateMany({
          where: { userId: user.userId },
          data: {
            version: { increment: 1 },
            credentials: null,
            vkUserId: null,
            displayName: '',
            scopes: [],
            expiresAt: null,
            lastCheckedAt: null,
            status: 'DISCONNECTED',
          },
        }),
        this.db.socialAttempt.deleteMany({ where: { userId: user.userId } }),
      ]);
      return this.status(user);
    });
  }
  check(user: VkRequestUser) {
    this.vk.requireConfigured();
    return this.serial(user.userId, async () => {
      const connection = await this.slot(user.userId);
      if (!connection.credentials || !connection.vkUserId)
        return this.status(user);
      try {
        let credentials = this.vk.decrypt<VkCredentials>(
          connection.credentials,
          user.userId,
        );
        if (
          !connection.expiresAt ||
          connection.expiresAt.getTime() < Date.now() + 60000
        ) {
          const grant = await this.vk.refresh(
            credentials,
            randomBytes(32).toString('base64url'),
          );
          if (grant.vkUserId !== connection.vkUserId) throw new VkFailure(true);
          credentials = grant.credentials;
          // Persist rotated refresh token before the separate user_info network request.
          await this.db.socialConnection.update({
            where: { userId: user.userId },
            data: {
              credentials: this.vk.encrypt(credentials, user.userId),
              expiresAt: grant.expiresAt,
              scopes: grant.scopes,
            },
          });
        }
        const identity = await this.vk.identity(credentials.accessToken);
        if (identity.vkUserId !== connection.vkUserId)
          throw new VkFailure(true);
        await this.db.socialConnection.update({
          where: { userId: user.userId },
          data: {
            displayName: identity.displayName,
            lastCheckedAt: new Date(),
            status: 'CONNECTED',
          },
        });
      } catch (error) {
        if (error instanceof VkFailure && error.revoked) {
          await this.db.socialConnection.update({
            where: { userId: user.userId },
            data: { status: 'RECONNECT_REQUIRED', credentials: null },
          });
        } else
          throw new ServiceUnavailableException(
            'VK временно недоступен. Попробуйте проверить подключение позже.',
          );
      }
      return this.status(user);
    });
  }
}
