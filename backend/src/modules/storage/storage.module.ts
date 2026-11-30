import { Module } from '@nestjs/common';
import { StorageService } from './storage.service.js';

/** Хранилище вложений: локальный каталог, см. `StorageService`. */
@Module({
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
