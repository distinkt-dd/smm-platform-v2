import { Module } from '@nestjs/common';
import { ChatService } from './chat.service.js';
import { ChatRepository } from './repositories/chat.repository.js';

/**
 * Хранение текстовых диалогов. HTTP-маршруты появятся в задаче #39, поэтому
 * контроллера здесь пока нет.
 */
@Module({
  providers: [ChatService, ChatRepository],
  exports: [ChatService],
})
export class ChatModule {}
