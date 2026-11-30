import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { StorageService } from '../storage/storage.service.js';
import { AttachmentsService } from './attachments.service.js';
import type { UploadedAttachment } from './types/chat.js';

/**
 * Что здесь проверяем.
 *
 * Сервис вложений решает, что считается фото, какие размеры допустимы и как
 * устроен ключ хранения. Диск заменён моком: проверяются аргументы записи и
 * то, что половина файлов не остаётся при ошибке на середине.
 */

const USER_ID = '2f1c6a52-6f9f-4a4e-9b1f-9d1c1e0b8a11';
const DIALOG_ID = '6d0b4a3e-1f5c-4b8e-9a77-0c2d3e4f5a6b';
const MEGABYTE = 1024 * 1024;

function upload(overrides: Partial<UploadedAttachment> = {}): UploadedAttachment {
  return {
    buffer: Buffer.from('data'),
    fileName: 'photo.png',
    mimeType: 'image/png',
    size: 1024,
    ...overrides,
  };
}

describe('AttachmentsService', () => {
  let service: AttachmentsService;

  const storageService = {
    save: vi.fn(),
    removeMany: vi.fn(),
    exists: vi.fn(),
    read: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    storageService.exists.mockResolvedValue(true);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttachmentsService,
        { provide: StorageService, useValue: storageService },
      ],
    }).compile();

    service = module.get<AttachmentsService>(AttachmentsService);
  });

  it('сохраняет фото под ключом владельца и диалога', async () => {
    const prepared = await service.saveUploads(USER_ID, DIALOG_ID, [
      upload({ fileName: 'Снимок экрана.PNG', mimeType: 'image/png' }),
    ]);

    expect(prepared).toHaveLength(1);
    expect(prepared[0]).toMatchObject({
      kind: 'PHOTO',
      fileName: 'Снимок экрана.PNG',
      mimeType: 'image/png',
      size: 1024,
    });
    expect(prepared[0].storageKey).toMatch(
      new RegExp(`^${USER_ID}/${DIALOG_ID}/[0-9a-f-]{36}\\.png$`),
    );
    expect(storageService.save).toHaveBeenCalledWith(
      prepared[0].storageKey,
      expect.any(Buffer),
    );
  });

  it('считает файлом всё, кроме безопасных форматов фото', async () => {
    const prepared = await service.saveUploads(USER_ID, DIALOG_ID, [
      upload({ fileName: 'brief.pdf', mimeType: 'application/pdf' }),
      upload({ fileName: 'icon.svg', mimeType: 'image/svg+xml' }),
    ]);

    expect(prepared.map((attachment) => attachment.kind)).toEqual([
      'FILE',
      'FILE',
    ]);
  });

  it('убирает расширение, если оно выглядит небезопасно', async () => {
    const prepared = await service.saveUploads(USER_ID, DIALOG_ID, [
      upload({ fileName: 'note.<script>', mimeType: 'text/plain' }),
    ]);

    expect(prepared[0].fileName).toBe('note.<script>');
    expect(prepared[0].storageKey.endsWith('.pdf')).toBe(false);
    expect(prepared[0].storageKey).not.toContain('<');
  });

  it('отклоняет фото больше 10 МБ', async () => {
    await expect(
      service.saveUploads(USER_ID, DIALOG_ID, [
        upload({ size: 10 * MEGABYTE + 1 }),
      ]),
    ).rejects.toMatchObject({
      status: 400,
      message: 'Фото не должно превышать 10 МБ!',
    });

    expect(storageService.save).not.toHaveBeenCalled();
  });

  it('отклоняет файл больше 20 МБ', async () => {
    await expect(
      service.saveUploads(USER_ID, DIALOG_ID, [
        upload({
          fileName: 'video.mp4',
          mimeType: 'video/mp4',
          size: 20 * MEGABYTE + 1,
        }),
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('отклоняет пустой файл', async () => {
    await expect(
      service.saveUploads(USER_ID, DIALOG_ID, [upload({ size: 0 })]),
    ).rejects.toMatchObject({
      status: 400,
      message: 'Нельзя прикрепить пустой файл!',
    });
  });

  it('убирает уже записанные файлы, если следующий не прошёл проверку', async () => {
    await expect(
      service.saveUploads(USER_ID, DIALOG_ID, [
        upload(),
        upload({ fileName: 'big.pdf', mimeType: 'application/pdf', size: 21 * MEGABYTE }),
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(storageService.removeMany).toHaveBeenCalledWith([
      expect.stringMatching(/\.png$/),
    ]);
  });

  it('проверяет наличие файла и отдаёт поток по ключу', async () => {
    await expect(service.exists('key')).resolves.toBe(true);
    service.read('key');
    expect(storageService.read).toHaveBeenCalledWith('key');
  });
});
