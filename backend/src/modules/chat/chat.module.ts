import { Module } from '@nestjs/common';
import { EnvConfig } from '../../common/configurations/env/env.service.js';
import { PolzaClient } from '../ai/polza.client.js';
import { GeneratePostController } from './generate-post.controller.js';
import { PostGenerationService } from './post-generation.service.js';
import { StorageModule } from '../storage/storage.module.js';
import { AttachmentsController } from './attachments.controller.js';
import { AttachmentsService } from './attachments.service.js';
import { ChatController } from './chat.controller.js';
import { TranscriptionController } from './transcription.controller.js';
import { ChatService } from './chat.service.js';
import { ChatRepository } from './repositories/chat.repository.js';

/**
 * Защищённый API диалогов текущего пользователя: создание, правка и удаление
 * диалога, история сообщений с вложениями и выдача файлов.
 */
@Module({
  imports: [StorageModule],
  controllers: [
    ChatController,
    AttachmentsController,
    GeneratePostController,
    TranscriptionController,
  ],
  providers: [
    ChatService,
    ChatRepository,
    AttachmentsService,
    PostGenerationService,
    {
      provide: PolzaClient,
      inject: [EnvConfig],
      useFactory: (env: EnvConfig) =>
        new PolzaClient(env.polzaApiKey, env.polzaModel),
    },
  ],
  exports: [ChatService],
})
export class ChatModule {}
