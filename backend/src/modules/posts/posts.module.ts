import { Module } from '@nestjs/common';
import { PostsController } from './posts.controller.js';
import { PostsService } from './posts.service.js';
import { PostsRepository } from './repositories/posts.repository.js';

/**
 * Защищённый API постов текущего пользователя: создание, чтение, правка
 * черновика и одобрение. Публикация на подключённую площадку — отдельный шаг
 * (#48) и использует `PostsService` из экспорта модуля.
 */
@Module({
  controllers: [PostsController],
  providers: [PostsService, PostsRepository],
  exports: [PostsService],
})
export class PostsModule {}
