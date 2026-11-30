import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { StorageService } from '../storage/storage.service.js';
import {
  ATTACHMENT_LIMITS,
  attachmentKindOf,
  normalizeFileName,
  storageKeyFor,
} from './attachment-rules.js';
import type {
  PreparedAttachment,
  UploadedAttachment,
} from './types/chat.js';

/**
 * Запись и удаление файлов вложений. Проверяет размер по виду, сохраняет
 * файлы до записи в базу и убирает уже записанные, если следующий шаг упал:
 * строки без файлов и файлы без строк не остаются.
 */
@Injectable()
export class AttachmentsService {
  constructor(private readonly storageService: StorageService) {}

  async saveUploads(
    userId: string,
    dialogId: string,
    uploads: UploadedAttachment[],
  ): Promise<PreparedAttachment[]> {
    const prepared: PreparedAttachment[] = [];

    try {
      for (const upload of uploads) {
        const kind = attachmentKindOf(upload);

        this.assertSize(upload, kind);

        const id = randomUUID();
        const storageKey = storageKeyFor(userId, dialogId, id, upload.fileName);

        await this.storageService.save(storageKey, upload.buffer);

        prepared.push({
          id,
          kind,
          fileName: normalizeFileName(upload.fileName),
          mimeType: upload.mimeType,
          size: upload.size,
          storageKey,
        });
      }

      return prepared;
    } catch (error) {
      // Ошибка на середине не должна оставить половину файлов на диске.
      await this.storageService.removeMany(
        prepared.map((attachment) => attachment.storageKey),
      );
      throw error;
    }
  }

  remove(keys: string[]): Promise<void> {
    return this.storageService.removeMany(keys);
  }

  exists(key: string): Promise<boolean> {
    return this.storageService.exists(key);
  }

  read(key: string) {
    return this.storageService.read(key);
  }

  private assertSize(
    upload: UploadedAttachment,
    kind: PreparedAttachment['kind'],
  ): void {
    if (upload.size <= 0) {
      throw new BadRequestException('Нельзя прикрепить пустой файл!');
    }

    if (kind === 'PHOTO' && upload.size > ATTACHMENT_LIMITS.photoBytes) {
      throw new BadRequestException('Фото не должно превышать 10 МБ!');
    }

    if (kind === 'FILE' && upload.size > ATTACHMENT_LIMITS.fileBytes) {
      throw new BadRequestException('Файл не должен превышать 20 МБ!');
    }
  }
}
