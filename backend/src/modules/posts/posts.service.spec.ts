import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PostsService } from './posts.service.js';
import { PostsRepository } from './repositories/posts.repository.js';
import type { PostSummary } from './types/posts.js';

/**
 * Что здесь проверяем.
 *
 * `PostsService` отвечает за то, что не зависит от базы: обрезку текста,
 * пустое изменение, различение «поста нет» (`404`) и «пост уже одобрен»
 * (`409`), а также идемпотентное одобрение. Репозиторий заменён моком,
 * поэтому тест не требует PostgreSQL. HTTP-статусы и валидация тела — в
 * `posts.controller.spec.ts` и `backend/test/posts.e2e-spec.ts`.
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

const APPROVED: PostSummary = { ...DRAFT, status: 'APPROVED' };

describe('PostsService', () => {
  let service: PostsService;

  const repository = {
    findPostsByUserId: vi.fn(),
    createPostByUserId: vi.fn(),
    findPostByUserId: vi.fn(),
    updateDraftPostByUserId: vi.fn(),
    approvePostByUserId: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostsService,
        { provide: PostsRepository, useValue: repository },
      ],
    }).compile();

    service = module.get<PostsService>(PostsService);
  });

  it('отдаёт посты владельца', async () => {
    repository.findPostsByUserId.mockResolvedValue([DRAFT]);

    await expect(service.listPosts(USER_ID)).resolves.toEqual([DRAFT]);
    expect(repository.findPostsByUserId).toHaveBeenCalledWith(USER_ID);
  });

  it('обрезает пробелы и передаёт `clientId` при создании', async () => {
    repository.createPostByUserId.mockResolvedValue({
      post: DRAFT,
      replayed: false,
    });

    await expect(
      service.createPost(USER_ID, { clientId: CLIENT_ID, text: '  Текст  ' }),
    ).resolves.toEqual({ post: DRAFT, replayed: false });

    expect(repository.createPostByUserId).toHaveBeenCalledWith(USER_ID, {
      clientId: CLIENT_ID,
      text: 'Текст',
    });
  });

  it('отдаёт сохранённый пост при повторе `clientId`', async () => {
    repository.createPostByUserId.mockResolvedValue({
      post: DRAFT,
      replayed: true,
    });

    await expect(
      service.createPost(USER_ID, { clientId: CLIENT_ID, text: 'Другой' }),
    ).resolves.toEqual({ post: DRAFT, replayed: true });
  });

  it('не отдаёт отсутствующий или чужой пост', async () => {
    repository.findPostByUserId.mockResolvedValue(null);

    await expect(service.getPost(USER_ID, POST_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('отклоняет пустое изменение до обращения к базе', async () => {
    await expect(service.updatePost(USER_ID, POST_ID, {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repository.findPostByUserId).not.toHaveBeenCalled();
  });

  it('сообщает 404, когда править нечего: пост отсутствует или чужой', async () => {
    repository.findPostByUserId.mockResolvedValue(null);

    await expect(
      service.updatePost(USER_ID, POST_ID, { text: 'Новый' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.updateDraftPostByUserId).not.toHaveBeenCalled();
  });

  it('не даёт изменить одобренный пост', async () => {
    repository.findPostByUserId.mockResolvedValue(APPROVED);

    await expect(
      service.updatePost(USER_ID, POST_ID, { text: 'Новый' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(repository.updateDraftPostByUserId).not.toHaveBeenCalled();
  });

  it('закрывает гонку с параллельным одобрением', async () => {
    repository.findPostByUserId.mockResolvedValue(DRAFT);
    repository.updateDraftPostByUserId.mockResolvedValue(null);

    await expect(
      service.updatePost(USER_ID, POST_ID, { text: 'Новый' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('правит черновик с обрезкой текста', async () => {
    const updated = { ...DRAFT, text: 'Новый текст' };
    repository.findPostByUserId.mockResolvedValue(DRAFT);
    repository.updateDraftPostByUserId.mockResolvedValue(updated);

    await expect(
      service.updatePost(USER_ID, POST_ID, { text: '  Новый текст  ' }),
    ).resolves.toEqual(updated);

    expect(repository.updateDraftPostByUserId).toHaveBeenCalledWith(
      USER_ID,
      POST_ID,
      { text: 'Новый текст' },
    );
  });

  it('одобряет пост', async () => {
    repository.approvePostByUserId.mockResolvedValue(APPROVED);

    await expect(service.approvePost(USER_ID, POST_ID)).resolves.toEqual(
      APPROVED,
    );
    expect(repository.approvePostByUserId).toHaveBeenCalledWith(
      USER_ID,
      POST_ID,
    );
  });

  it('не одобряет отсутствующий пост', async () => {
    repository.approvePostByUserId.mockResolvedValue(null);

    await expect(service.approvePost(USER_ID, POST_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
