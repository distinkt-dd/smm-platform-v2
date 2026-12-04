import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module.js';
import { SocialController } from './social.controller.js';
import { SocialService } from './social.service.js';
import { VkProvider } from './vk.provider.js';

import { TelegramController } from './telegram.controller.js';
import { TelegramProvider } from './telegram.provider.js';
import { TelegramService } from './telegram.service.js';

import { ScheduledPublicationController } from './scheduled-publication.controller.js';
import { ScheduledPublicationService } from './scheduled-publication.service.js';

@Module({
  imports: [StorageModule],
  controllers: [SocialController, TelegramController, ScheduledPublicationController],
  providers: [SocialService, VkProvider, TelegramService, TelegramProvider, ScheduledPublicationService],
})
export class SocialModule {}
