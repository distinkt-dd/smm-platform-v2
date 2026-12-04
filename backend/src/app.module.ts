import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { EnvModule } from './common/configurations/env/env.module.js';
import { envSchema } from './common/configurations/env/env.validation.js';
import { HealthModule } from './modules/health/health.module.js';
import { PrismaModule } from './modules/prisma/prisma.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { TokenModule } from './modules/token/token.module.js';
import { ProfileModule } from './modules/profile/profile.module.js';
import { ChatModule } from './modules/chat/chat.module.js';
import { PostsModule } from './modules/posts/posts.module.js';
import { SocialModule } from './modules/social/social.module.js';
import { APP_GUARD } from '@nestjs/core';
import { CsrfGuard } from './common/guards/csrf.guard.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: '.env',
      isGlobal: true,
      validationSchema: envSchema,
    }),
    PrismaModule,
    HealthModule,
    EnvModule,
    AuthModule,
    TokenModule,
    ProfileModule,
    ChatModule,
    PostsModule,
    SocialModule,
  ],
  controllers: [AppController],
  providers: [AppService, { provide: APP_GUARD, useClass: CsrfGuard }],
})
export class AppModule {}
