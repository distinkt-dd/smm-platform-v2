import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module.js';
import { AttachmentsController } from './attachments.controller.js';
import { AttachmentsService } from './attachments.service.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import { ChatRepository } from './repositories/chat.repository.js';

/**
 * Защищённый API диалогов текущего пользователя: создание, правка и удаление
 * диалога, история сообщений с вложениями и выдача файлов.
 */
@Module({
  imports: [StorageModule],
  controllers: [ChatController, AttachmentsController],
  providers: [ChatService, ChatRepository, AttachmentsService],
  exports: [ChatService],
})
export class ChatModule {}
