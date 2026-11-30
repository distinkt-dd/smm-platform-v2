import { Injectable, OnModuleInit } from '@nestjs/common';
import { createReadStream, type ReadStream } from 'node:fs';
import { access, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { EnvConfig } from '../../common/configurations/env/env.service.js';

/**
 * Хранилище вложений. Сейчас это каталог на локальном диске backend
 * (`UPLOAD_DIR`), но сервис работает только с ключами и байтами, поэтому
 * объектное хранилище подключается отдельной реализацией без правки чата.
 *
 * Ключ — относительный путь вида `<userId>/<dialogId>/<attachmentId><ext>`.
 * Всё, что выходит за корень хранилища, отклоняется: ключи приходят из базы,
 * но проверка страхует от испорченных записей.
 */
@Injectable()
export class StorageService implements OnModuleInit {
  private readonly root: string;

  constructor(envConfig: EnvConfig) {
    this.root = resolve(envConfig.uploadDir ?? './uploads');
  }

  async onModuleInit(): Promise<void> {
    await mkdir(this.root, { recursive: true });
  }

  /** Абсолютный путь по ключу; вне корня хранилища ключ запрещён. */
  pathOf(key: string): string {
    const target = resolve(this.root, key);

    if (!target.startsWith(this.root + sep)) {
      throw new Error(`Некорректный ключ файла: ${key}`);
    }

    return target;
  }

  async save(key: string, data: Buffer): Promise<void> {
    const target = this.pathOf(key);

    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, data);
  }

  read(key: string): ReadStream {
    return createReadStream(this.pathOf(key));
  }

  async exists(key: string): Promise<boolean> {
    try {
      await access(this.pathOf(key));
      return true;
    } catch {
      return false;
    }
  }

  async remove(key: string): Promise<void> {
    await rm(this.pathOf(key), { force: true });
  }

  async removeMany(keys: string[]): Promise<void> {
    await Promise.all(keys.map((key) => this.remove(key)));
  }
}
