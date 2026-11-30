import type { AttachmentKind } from '../../generated/prisma/enums.js';
import type { UploadedAttachment } from './types/chat.js';

/**
 * Лимиты вложений. Количество считается по диалогу: фото — это референсы,
 * их можно приложить не больше десяти на задачу, файлов — не больше трёх.
 * Размер проверяется отдельно по виду: фото меньше, чем файл.
 */
export const ATTACHMENT_LIMITS = {
  photoBytes: 10 * 1024 * 1024,
  fileBytes: 20 * 1024 * 1024,
  photosPerMessage: 1,
  filesPerMessage: 3,
  photosPerDialog: 10,
  filesPerDialog: 3,
} as const;

/**
 * Форматы, которые показываются в ленте как фото-превью. Всё остальное,
 * включая `image/svg+xml`, считается файлом и выдаётся на скачивание.
 */
const PHOTO_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export function classifyAttachment(mimeType: string): AttachmentKind {
  return PHOTO_MIME_TYPES.has(mimeType.toLowerCase()) ? 'PHOTO' : 'FILE';
}

/** Имя для показа: без каталогов, управляющих символов и хвостовых точек. */
export function normalizeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[. ]+$/g, '')
    .trim();

  return (cleaned || 'file').slice(0, 200);
}

/** Расширение для ключа хранения: только короткий набор символов. */
export function safeExtension(name: string): string {
  const match = /(\.[a-z0-9]{1,10})$/i.exec(normalizeFileName(name));

  return match ? match[1].toLowerCase() : '';
}

/** Ключ хранения: владелец и диалог разделяют файлы разных пользователей. */
export function storageKeyFor(
  userId: string,
  dialogId: string,
  attachmentId: string,
  fileName: string,
): string {
  return [userId, dialogId, `${attachmentId}${safeExtension(fileName)}`].join(
    '/',
  );
}

/** Вид загруженного файла без обращения к базе. */
export function attachmentKindOf(upload: UploadedAttachment): AttachmentKind {
  return classifyAttachment(upload.mimeType);
}
