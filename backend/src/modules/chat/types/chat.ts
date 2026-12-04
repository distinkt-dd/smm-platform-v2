import type { Prisma } from '../../../generated/prisma/client.js';
import type {
  AttachmentKind,
  MessageRole,
  WorkType,
} from '../../../generated/prisma/enums.js';

/**
 * Поля диалога, которые видит клиент. `userId` — внутренняя связь: владелец
 * проверяется на сервере и наружу не отдаётся.
 */
export type DialogSummary = {
  id: string;
  title: string;
  description: string | null;
  workType: WorkType;
  createdAt: Date;
  updatedAt: Date;
};

/** Вложение в ответе API: `url` — относительный путь защищённой выдачи файла. */
export type AttachmentSummary = {
  id: string;
  kind: AttachmentKind;
  fileName: string;
  mimeType: string;
  size: number;
  url: string;
};

/** Поля сообщения, которые видит клиент. */
export type ChatMessage = {
  id: string;
  role: MessageRole;
  text: string;
  postGeneration?: Prisma.JsonValue;
  createdAt: Date;
  attachments: AttachmentSummary[];
};

/** То, что читает репозиторий: URL добавляет прикладной слой. */
export type StoredMessage = {
  id: string;
  role: MessageRole;
  text: string;
  postGeneration?: Prisma.JsonValue;
  createdAt: Date;
  attachments: Array<Omit<AttachmentSummary, 'url'>>;
};

/** Данные создания диалога: название, необязательное описание и тип работы. */
export type CreateDialogInput = {
  title: string;
  description: string | null;
  workType: WorkType;
};

/** Изменяемые поля диалога; отсутствующее поле остаётся прежним. */
export type UpdateDialogInput = {
  title?: string;
  description?: string | null;
  workType?: WorkType;
};

/**
 * Загруженный файл после multer. Содержимое держится в памяти: файлы
 * сохраняются на диск только после проверки лимитов.
 */
export type UploadedAttachment = {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  size: number;
};

/** Файлы сообщения: фото отдельным полем, остальные — списком. */
export type MessageUploads = {
  photo?: UploadedAttachment;
  photos?: UploadedAttachment[];
  files: UploadedAttachment[];
};

/** Строка вложения, подготовленная к записи: файл уже на диске. */
export type PreparedAttachment = {
  id: string;
  kind: AttachmentKind;
  fileName: string;
  mimeType: string;
  size: number;
  storageKey: string;
};

/** Результат отправки сообщения: `replayed` — запись уже была сохранена. */
export type CreateMessageResult = {
  message: ChatMessage;
  replayed: boolean;
};

/** То же для репозитория: путь файла добавляет прикладной слой. */
export type StoredMessageResult = {
  message: StoredMessage;
  replayed: boolean;
};

/** Метаданные файла для выдачи по защищённому маршруту. */
export type AttachmentDownload = {
  fileName: string;
  mimeType: string;
  size: number;
  kind: AttachmentKind;
  storageKey: string;
};
