import { Module } from '@nestjs/common';
import { SocialController } from './social.controller.js';
import { SocialService } from './social.service.js';
import { VkProvider } from './vk.provider.js';

@Module({
  controllers: [SocialController],
  providers: [SocialService, VkProvider],
})
export class SocialModule {}
