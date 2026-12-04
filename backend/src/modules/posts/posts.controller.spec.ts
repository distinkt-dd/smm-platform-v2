import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Request, Response } from 'express';
import { TUserPublic } from '../../common/types/user.js';
import { PostsController } from './posts.controller.js';
import { PostsService } from './posts.service.js';
import type { PostSummary } from './types/posts.js';

/**
 * Что здесь проверяем.
 *
 * Контроллер не принимает решений о данных: берёт `req.user.id` из токена,
 * `:id` из пути и тело из запроса, затем вызывает сервис. Сервис замокан,
 * поэтому проверяются передача аргументов, статус повтора `200` вместо `201`
 * и отсутствие подмены `404`. Маршруты и валидация — в
 * `backend/test/posts.e2e-spec.ts`.
 */

const USER_ID = '2f1c6a52-6f9f-4a4e-9b1f-9d1c1e0b8a11';
const POST_ID = '6d0b4a3e-1f5c-4b8e-9a77-0c2d3e4f5a6b';
const CLIENT_ID = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const NOW = new Date('2026-12-04T09:00:00.000Z');

const DRAFT: PostSummary = {
  id: POST_ID,
  text: 'Текст поста',
  status: 'DRAFT',
  createdAt: NOW,
  updatedAt: NOW,
};

// Контроллер читает только `req.user.id`, остальной `Request` не нужен.
const request = { user: { id: USER_ID } } as Request & { user: TUserPublic };

function responseMock() {
  return { status: vi.fn() };
}

describe('PostsController', () => {
  let controller: PostsController;

  const postsService = {
    listPosts: vi.fn(),
    createPost: vi.fn(),
    getPost: vi.fn(),
    updatePost: vi.fn(),
    approvePost: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PostsController],
      providers: [{ provide: PostsService, useValue: postsService }],
    }).compile();

    controller = module.get<PostsController>(PostsController);
  });

  it('отдаёт список постов авторизованного пользователя', async () => {
    postsService.listPosts.mockResolvedValue([DRAFT]);

    await expect(controller.listPosts(request)).resolves.toEqual([DRAFT]);
    expect(postsService.listPosts).toHaveBeenCalledWith(USER_ID);
  });

  it('создаёт пост и оставляет статус 201', async () => {
    postsService.createPost.mockResolvedValue({
      post: DRAFT,
      replayed: false,
    });
    const res = responseMock();

    await expect(
      controller.createPost(
        { clientId: CLIENT_ID, text: DRAFT.text },
        request,
        res as unknown as Response,
      ),
    ).resolves.toEqual(DRAFT);

    expect(postsService.createPost).toHaveBeenCalledWith(USER_ID, {
      clientId: CLIENT_ID,
      text: DRAFT.text,
    });
    expect(res.status).not.toHaveBeenCalled();
  });

  it('на повторе создания отдаёт 200 и сохранённый пост', async () => {
    postsService.createPost.mockResolvedValue({
      post: DRAFT,
      replayed: true,
    });
    const res = responseMock();

    await expect(
      controller.createPost(
        { clientId: CLIENT_ID, text: DRAFT.text },
        request,
        res as unknown as Response,
      ),
    ).resolves.toEqual(DRAFT);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('читает, правит и одобряет пост по `:id`', async () => {
    postsService.getPost.mockResolvedValue(DRAFT);
    postsService.updatePost.mockResolvedValue({ ...DRAFT, text: 'Новый' });
    postsService.approvePost.mockResolvedValue({
      ...DRAFT,
      status: 'APPROVED',
    });

    await expect(controller.getPost(POST_ID, request)).resolves.toEqual(DRAFT);
    expect(postsService.getPost).toHaveBeenCalledWith(USER_ID, POST_ID);

    await expect(
      controller.updatePost(POST_ID, { text: 'Новый' }, request),
    ).resolves.toMatchObject({ text: 'Новый' });
    expect(postsService.updatePost).toHaveBeenCalledWith(USER_ID, POST_ID, {
      text: 'Новый',
    });

    await expect(
      controller.approvePost(POST_ID, request),
    ).resolves.toMatchObject({ status: 'APPROVED' });
    expect(postsService.approvePost).toHaveBeenCalledWith(USER_ID, POST_ID);
  });

  it('не подменяет 404 сервиса успешным ответом', async () => {
    postsService.getPost.mockRejectedValue(
      new NotFoundException('Пост не найден!'),
    );

    await expect(controller.getPost(POST_ID, request)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
