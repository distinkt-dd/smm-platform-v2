import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  CreatePostInput,
  CreatePostResult,
  PostSummary,
  UpdatePostInput,
} from '../types/posts.js';

/**
 * Наружу отдаём только эти поля. `user_id` и `client_id` — внутренние связи:
 * владелец проверяется в `where`, а `clientId` нужен только для повтора
 * создания и в ответы не попадает.
 */
const POST_PUBLIC_SELECT = {
  id: true,
  text: true,
  status: true,
  createdAt: true,
  updatedAt: true,
};

/**
 * Работа с постами в базе. Репозиторий не бросает HTTP-исключений: отказ
 * сообщается через `null`, а `404` из него делает сервис. Проверка владельца
 * встроена в `where`, поэтому чужой пост для репозитория выглядит как
 * отсутствующий.
 */
@Injectable()
export class PostsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  /**
   * Создаёт пост владельца. Повтор с тем же `clientId` возвращает уже
   * сохранённый пост и ничего не создаёт — в том числе когда повтор пришёл
   * параллельно и запись успела вставиться первой.
   */
  async createPostByUserId(
    userId: string,
    input: CreatePostInput,
  ): Promise<CreatePostResult> {
    const existing = await this.findPostByUserAndClientId(
      userId,
      input.clientId,
    );

    if (existing) {
      return { post: existing, replayed: true };
    }

    try {
      const post = await this.prismaService.post.create({
        data: { userId, clientId: input.clientId, text: input.text },
        select: POST_PUBLIC_SELECT,
      });

      return { post, replayed: false };
    } catch (error) {
      // Параллельный повтор мог успеть вставить пост первым: отдаём
      // сохранённый, как и в предварительной проверке.
      if (this.isUniqueViolation(error)) {
        const raced = await this.findPostByUserAndClientId(
          userId,
          input.clientId,
        );

        if (raced) {
          return { post: raced, replayed: true };
        }
      }

      throw error;
    }
  }

  /** `null` — поста нет или он принадлежит другому пользователю. */
  async findPostByUserId(
    userId: string,
    postId: string,
  ): Promise<PostSummary | null> {
    return await this.prismaService.post.findFirst({
      where: { id: postId, userId },
      select: POST_PUBLIC_SELECT,
    });
  }

  /** `null` — поста с таким `clientId` у пользователя нет. */
  async findPostByUserAndClientId(
    userId: string,
    clientId: string,
  ): Promise<PostSummary | null> {
    return await this.prismaService.post.findUnique({
      where: { userId_clientId: { userId, clientId } },
      select: POST_PUBLIC_SELECT,
    });
  }

  /** Посты владельца: последний изменённый первым. */
  async findPostsByUserId(userId: string): Promise<PostSummary[]> {
    return await this.prismaService.post.findMany({
      where: { userId },
      select: POST_PUBLIC_SELECT,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
    });
  }

  /**
   * Меняет текст черновика. Одобренный пост править нельзя, поэтому `status`
   * входит в `where`: параллельное одобрение не перезапишет текст.
   * `null` — поста нет, он чужой или уже одобрен.
   */
  async updateDraftPostByUserId(
    userId: string,
    postId: string,
    data: UpdatePostInput,
  ): Promise<PostSummary | null> {
    const { count } = await this.prismaService.post.updateMany({
      where: { id: postId, userId, status: 'DRAFT' },
      data,
    });

    if (count === 0) {
      return null;
    }

    return await this.findPostByUserId(userId, postId);
  }

  /**
   * Одобряет черновик. Повторный вызов возвращает пост без записи: одобренный
   * пост не меняется и не двигает `updatedAt`, поэтому порядок списка не
   * прыгает от повторного нажатия. `null` — поста нет или он чужой.
   */
  async approvePostByUserId(
    userId: string,
    postId: string,
  ): Promise<PostSummary | null> {
    const post = await this.findPostByUserId(userId, postId);

    if (!post) {
      return null;
    }

    if (post.status === 'APPROVED') {
      return post;
    }

    await this.prismaService.post.updateMany({
      where: { id: postId, userId, status: 'DRAFT' },
      data: { status: 'APPROVED' },
    });

    return await this.findPostByUserId(userId, postId);
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
