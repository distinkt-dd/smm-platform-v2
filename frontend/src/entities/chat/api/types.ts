/**
 * Типы повторяют ответы `me/dialogs`. Даты приходят строками ISO, как и в
 * остальном API: `createdAt` и `updatedAt` — строки, а не `Date`.
 */

/** Тип работы, которую ведёт пользователь в диалоге. */
export type WorkType = "POST" | "STORIES" | "REELS";

/** Вид вложения: фото-референс или произвольный файл. */
export type AttachmentKind = "PHOTO" | "FILE";

/** Диалог в списке `GET /me/dialogs`. */
export type DialogSummary = {
    id: string;
    title: string;
    description: string | null;
    workType: WorkType;
    createdAt: string;
    updatedAt: string;
};

/** Роль автора сообщения. */
export type MessageRole = "USER" | "ASSISTANT";

/** Вложение сообщения; `url` — относительный путь защищённой выдачи. */
export type Attachment = {
    id: string;
    kind: AttachmentKind;
    fileName: string;
    mimeType: string;
    size: number;
    url: string;
};

export type PostGeneration =
    | { kind: "clarification" }
    | { kind: "draft"; photoIds?: string[]; photos: { id: string; role: string }[] };

/** Поля сообщения, которые видит клиент. */
export type ChatMessage = {
    id: string;
    role: MessageRole;
    text: string;
    createdAt: string;
    attachments: Attachment[];
    postGeneration?: PostGeneration;
};

/** Тело создания и изменения диалога: форма отправляет все три поля. */
export type DialogRequest = {
    title: string;
    description: string;
    workType: WorkType;
};

/** Данные отправки сообщения: текст необязателен, если есть вложения. */
export type SendMessageRequest = {
    clientId: string;
    text: string;
    photos: File[];
    files: File[];
};
