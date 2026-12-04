import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import { PostsRepository } from './repositories/posts.repository.js';
import type { CreatePostResult, PostSummary } from './types/posts.js';

/**
 * Прикладной слой постов. Репозиторий сообщает об отказе через `null`, а
 * сервис переводит это в HTTP-ответы: `404` одинаков для чужого, отсутствующего
 * и битого поста, `409` — для попытки изменить одобренный пост, `400` — для
 * пустого изменения.
 */
@Injectable()
export class PostsService {
  constructor(private readonly postsRepository: PostsRepository) {}

  async listPosts(userId: string): Promise<PostSummary[]> {
    return await this.postsRepository.findPostsByUserId(userId);
  }

  /** Создаёт пост. Повтор с тем же `clientId` возвращает сохранённый пост. */
  async createPost(
    userId: string,
    dto: CreatePostDto,
  ): Promise<CreatePostResult> {
    return await this.postsRepository.createPostByUserId(userId, {
      clientId: dto.clientId,
      text: dto.text.trim(),
    });
  }

  async getPost(userId: string, postId: string): Promise<PostSummary> {
    const post = await this.postsRepository.findPostByUserId(userId, postId);

    if (!post) {
      throw new NotFoundException('Пост не найден!');
    }

    return post;
  }

  /**
   * Меняет текст черновика. Одобренный пост править нельзя: статус
   * проверяется до записи, а `status` в `where` обновления закрывает гонку с
   * параллельным одобрением.
   */
  async updatePost(
    userId: string,
    postId: string,
    dto: UpdatePostDto,
  ): Promise<PostSummary> {
    if (!Object.values(dto).some((value) => value !== undefined)) {
      throw new BadRequestException(
        'Нужно передать хотя бы одно поле для изменения!',
      );
    }

    const existing = await this.postsRepository.findPostByUserId(userId, postId);

    if (!existing) {
      throw new NotFoundException('Пост не найден!');
    }

    if (existing.status === 'APPROVED') {
      throw new ConflictException('Одобренный пост нельзя изменить!');
    }

    const post = await this.postsRepository.updateDraftPostByUserId(
      userId,
      postId,
      { text: dto.text?.trim() },
    );

    // Между проверкой и записью пост могли одобрить параллельно.
    if (!post) {
      throw new ConflictException('Одобренный пост нельзя изменить!');
    }

    return post;
  }

  /**
   * Одобряет пост. Повтор возвращает `200` и сохранённый пост: одобрение
   * идемпотентно и само по себе не публикует пост.
   */
  async approvePost(userId: string, postId: string): Promise<PostSummary> {
    const post = await this.postsRepository.approvePostByUserId(
      userId,
      postId,
    );

    if (!post) {
      throw new NotFoundException('Пост не найден!');
    }

    return post;
  }
}
