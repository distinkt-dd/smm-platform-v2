import { Module } from '@nestjs/common';
import { SocialController } from './social.controller.js';
import { SocialService } from './social.service.js';
import { VkProvider } from './vk.provider.js';

import { TelegramController } from './telegram.controller.js';
import { TelegramProvider } from './telegram.provider.js';
import { TelegramService } from './telegram.service.js';

@Module({
  controllers: [SocialController, TelegramController],
  providers: [SocialService, VkProvider, TelegramService, TelegramProvider],
})
export class SocialModule {}
