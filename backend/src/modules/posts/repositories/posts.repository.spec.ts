import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { PostSummary } from '../types/posts.js';
import { PostsRepository } from './posts.repository.js';

/**
 * Что здесь проверяем.
 *
 * Репозиторий отвечает за границу владельца, стабильный порядок списка,
 * повтор создания по `clientId`, защиту одобренного поста в `where` и
 * идемпотентное одобрение. База заменена моком `PrismaService`: проверяются
 * аргументы запросов, а не PostgreSQL. Реальную запись, чтение и изоляцию
 * проверяет `backend/test/posts.e2e-spec.ts`.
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

const POST_SELECT = {
  id: true,
  text: true,
  status: true,
  createdAt: true,
  updatedAt: true,
};

describe('PostsRepository', () => {
  let repository: PostsRepository;

  const prisma = {
    post: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      updateMany: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostsRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = module.get<PostsRepository>(PostsRepository);
  });

  it('создаёт пост владельца с публичными полями', async () => {
    prisma.post.findUnique.mockResolvedValue(null);
    prisma.post.create.mockResolvedValue(DRAFT);

    await expect(
      repository.createPostByUserId(USER_ID, {
        clientId: CLIENT_ID,
        text: DRAFT.text,
      }),
    ).resolves.toEqual({ post: DRAFT, replayed: false });

    expect(prisma.post.create).toHaveBeenCalledWith({
      data: { userId: USER_ID, clientId: CLIENT_ID, text: DRAFT.text },
      select: POST_SELECT,
    });
  });

  it('возвращает сохранённый пост при повторе `clientId`', async () => {
    prisma.post.findUnique.mockResolvedValue(DRAFT);

    await expect(
      repository.createPostByUserId(USER_ID, {
        clientId: CLIENT_ID,
        text: 'Другой текст',
      }),
    ).resolves.toEqual({ post: DRAFT, replayed: true });
    expect(prisma.post.create).not.toHaveBeenCalled();
  });

  it('отдаёт сохранённый пост, если параллельный повтор успел первым', async () => {
    prisma.post.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(DRAFT);
    prisma.post.create.mockRejectedValue(uniqueViolation());

    await expect(
      repository.createPostByUserId(USER_ID, {
        clientId: CLIENT_ID,
        text: DRAFT.text,
      }),
    ).resolves.toEqual({ post: DRAFT, replayed: true });
  });

  it('пробрасывает ошибку базы, если повтора на самом деле нет', async () => {
    prisma.post.findUnique.mockResolvedValue(null);
    prisma.post.create.mockRejectedValue(uniqueViolation());

    await expect(
      repository.createPostByUserId(USER_ID, {
        clientId: CLIENT_ID,
        text: DRAFT.text,
      }),
    ).rejects.toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
  });

  it('ищет пост по `id` и владельцу', async () => {
    prisma.post.findFirst.mockResolvedValue(DRAFT);

    await expect(repository.findPostByUserId(USER_ID, POST_ID)).resolves.toEqual(
      DRAFT,
    );
    expect(prisma.post.findFirst).toHaveBeenCalledWith({
      where: { id: POST_ID, userId: USER_ID },
      select: POST_SELECT,
    });
  });

  it('отдаёт посты владельца, последний изменённый первым', async () => {
    prisma.post.findMany.mockResolvedValue([DRAFT]);

    await expect(repository.findPostsByUserId(USER_ID)).resolves.toEqual([
      DRAFT,
    ]);
    expect(prisma.post.findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      select: POST_SELECT,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
    });
  });

  it('меняет только черновик владельца', async () => {
    prisma.post.updateMany.mockResolvedValue({ count: 1 });
    prisma.post.findFirst.mockResolvedValue({ ...DRAFT, text: 'Новый' });

    await expect(
      repository.updateDraftPostByUserId(USER_ID, POST_ID, { text: 'Новый' }),
    ).resolves.toMatchObject({ text: 'Новый' });

    expect(prisma.post.updateMany).toHaveBeenCalledWith({
      where: { id: POST_ID, userId: USER_ID, status: 'DRAFT' },
      data: { text: 'Новый' },
    });
  });

  it('не меняет одобренный пост: `status` входит в условие', async () => {
    prisma.post.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      repository.updateDraftPostByUserId(USER_ID, POST_ID, { text: 'Новый' }),
    ).resolves.toBeNull();
    expect(prisma.post.findFirst).not.toHaveBeenCalled();
  });

  it('не одобряет отсутствующий или чужой пост', async () => {
    prisma.post.findFirst.mockResolvedValue(null);

    await expect(
      repository.approvePostByUserId(USER_ID, POST_ID),
    ).resolves.toBeNull();
    expect(prisma.post.updateMany).not.toHaveBeenCalled();
  });

  it('повторное одобрение не пишет и не двигает `updatedAt`', async () => {
    prisma.post.findFirst.mockResolvedValue(APPROVED);

    await expect(
      repository.approvePostByUserId(USER_ID, POST_ID),
    ).resolves.toEqual(APPROVED);
    expect(prisma.post.updateMany).not.toHaveBeenCalled();
  });

  it('одобряет черновик и возвращает свежие поля', async () => {
    prisma.post.findFirst
      .mockResolvedValueOnce(DRAFT)
      .mockResolvedValueOnce(APPROVED);
    prisma.post.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      repository.approvePostByUserId(USER_ID, POST_ID),
    ).resolves.toEqual(APPROVED);

    expect(prisma.post.updateMany).toHaveBeenCalledWith({
      where: { id: POST_ID, userId: USER_ID, status: 'DRAFT' },
      data: { status: 'APPROVED' },
    });
  });
});

/** Та же ошибка, что Prisma бросает при нарушении уникального индекса. */
function uniqueViolation(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: '7.10.1',
  });
}
