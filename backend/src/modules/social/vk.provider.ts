import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export class VkFailure extends Error {
  constructor(readonly revoked = false) {
    super('Не удалось проверить доступ VK');
  }
}
export interface VkCredentials {
  accessToken: string;
  refreshToken: string;
  deviceId: string;
}
export interface VkGrant {
  credentials: VkCredentials;
  expiresAt: Date;
  scopes: string[];
  vkUserId: string;
}

@Injectable()
export class VkProvider {
  readonly clientId = process.env.VK_CLIENT_ID ?? '';
  readonly redirectUri = process.env.VK_REDIRECT_URI ?? '';
  private readonly key = process.env.SOCIAL_ENCRYPTION_KEY ?? '';

  get configured() {
    return !!(this.clientId && this.redirectUri && this.key);
  }
  constructor() {
    if (![this.clientId, this.redirectUri, this.key].some(Boolean)) return;
    if (
      !this.configured ||
      !/^\d+$/.test(this.clientId) ||
      Buffer.from(this.key, 'base64').length !== 32 ||
      Buffer.from(this.key, 'base64').toString('base64') !== this.key
    )
      throw new Error(
        'VK: задайте VK_CLIENT_ID, VK_REDIRECT_URI и отдельный SOCIAL_ENCRYPTION_KEY (32 байта base64)',
      );
    const url = new URL(this.redirectUri);
    if (
      url.pathname !== '/profile' ||
      url.search ||
      url.hash ||
      url.username ||
      url.password ||
      url.protocol !== 'https:'
    )
      throw new Error(
        'VK_REDIRECT_URI должен быть HTTPS-адресом страницы /profile',
      );
    if (process.env.JWT_SECRET === this.key)
      throw new Error(
        'SOCIAL_ENCRYPTION_KEY должен отличаться от остальных ключей',
      );
  }
  requireConfigured() {
    if (!this.configured)
      throw new ServiceUnavailableException('Подключение VK пока не настроено');
  }
  encrypt(value: unknown, owner: string): string {
    this.requireConfigured();
    const iv = randomBytes(12);
    const cipher = createCipheriv(
      'aes-256-gcm',
      Buffer.from(this.key, 'base64'),
      iv,
    );
    cipher.setAAD(Buffer.from(owner));
    const body = Buffer.concat([
      cipher.update(JSON.stringify(value)),
      cipher.final(),
    ]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
  }
  decrypt<T>(value: string, owner: string): T {
    const data = Buffer.from(value, 'base64');
    const cipher = createDecipheriv(
      'aes-256-gcm',
      Buffer.from(this.key, 'base64'),
      data.subarray(0, 12),
    );
    cipher.setAAD(Buffer.from(owner));
    cipher.setAuthTag(data.subarray(12, 28));
    return JSON.parse(
      Buffer.concat([
        cipher.update(data.subarray(28)),
        cipher.final(),
      ]).toString(),
    ) as T;
  }
  authorize(state: string, challenge: string) {
    this.requireConfigured();
    return `https://id.vk.ru/authorize?${new URLSearchParams({ client_id: this.clientId, redirect_uri: this.redirectUri, response_type: 'code', state, code_challenge: challenge, code_challenge_method: 's256', scope: 'vkid.personal_info', prompt: 'login' })}`;
  }
  private async call(
    path: string,
    params: Record<string, string>,
  ): Promise<Record<string, unknown>> {
    try {
      const response = await fetch(`https://id.vk.ru/oauth2/${path}`, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
        body: new URLSearchParams({ client_id: this.clientId, ...params }),
      });
      if (response.status === 429 || response.status >= 500)
        throw new VkFailure();
      const data = (await response.json()) as Record<string, unknown>;
      if (typeof data.error === 'string' && data.error)
        throw new VkFailure(
          ['invalid_grant', 'invalid_token', 'access_denied'].includes(
            data.error,
          ),
        );
      if (data.error) throw new VkFailure();
      if (!response.ok) throw new VkFailure();
      return data;
    } catch (error) {
      if (error instanceof VkFailure) throw error;
      throw new VkFailure();
    }
  }
  private grant(
    data: Record<string, unknown>,
    deviceId: string,
    state: string,
  ): VkGrant {
    if (
      data.state !== state ||
      typeof data.access_token !== 'string' ||
      !data.access_token ||
      typeof data.refresh_token !== 'string' ||
      !data.refresh_token ||
      !Number.isFinite(data.expires_in) ||
      Number(data.expires_in) <= 0 ||
      !/^\d+$/.test(String(data.user_id))
    )
      throw new VkFailure();
    return {
      credentials: {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        deviceId,
      },
      vkUserId: String(data.user_id),
      scopes:
        typeof data.scope === 'string'
          ? data.scope.split(/[ ,]+/).filter(Boolean)
          : [],
      expiresAt: new Date(Date.now() + Number(data.expires_in) * 1000),
    };
  }
  async exchange(
    code: string,
    deviceId: string,
    verifier: string,
    state: string,
  ) {
    return this.grant(
      await this.call('auth', {
        grant_type: 'authorization_code',
        code,
        device_id: deviceId,
        code_verifier: verifier,
        state,
        redirect_uri: this.redirectUri,
      }),
      deviceId,
      state,
    );
  }
  async refresh(credentials: VkCredentials, state: string) {
    return this.grant(
      await this.call('auth', {
        grant_type: 'refresh_token',
        refresh_token: credentials.refreshToken,
        device_id: credentials.deviceId,
        state,
        redirect_uri: this.redirectUri,
      }),
      credentials.deviceId,
      state,
    );
  }
  async identity(accessToken: string) {
    const data = await this.call('user_info', { access_token: accessToken });
    const user = data.user as Record<string, unknown> | undefined;
    if (!user || !/^\d+$/.test(String(user.user_id))) throw new VkFailure();
    const name = [user.first_name, user.last_name]
      .filter((v) => typeof v === 'string')
      .join(' ')
      .trim()
      .slice(0, 200);
    return {
      vkUserId: String(user.user_id),
      displayName: name || 'Страница ВКонтакте',
    };
  }
}
