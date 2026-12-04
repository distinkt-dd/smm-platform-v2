import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './env.validation.js';

@Injectable()
export class EnvConfig {
  constructor(private readonly configService: ConfigService<Env, true>) {}

  get databaseUrl(): string {
    return this.configService.getOrThrow('DATABASE_URL');
  }

  get appPort(): number {
    return this.configService.getOrThrow('PORT');
  }

  get appHost(): string | undefined {
    return this.configService.get('API_HOST');
  }

  get jwtSecret(): string {
    return this.configService.getOrThrow('JWT_SECRET');
  }

  get polzaApiKey(): string | undefined {
    return this.configService.get('POLZA_API_KEY');
  }

  get polzaModel(): string {
    return this.configService.getOrThrow('POLZA_MODEL');
  }

  get uploadDir(): string {
    return this.configService.get<string>('UPLOAD_DIR') ?? './uploads';
  }
}
