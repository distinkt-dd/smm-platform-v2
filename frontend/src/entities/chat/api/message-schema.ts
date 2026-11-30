import { z } from "zod";

/**
 * Тексты повторяют сообщения `CreateMessageDto` и сервиса вложений на
 * backend: композер проверяет данные локально теми же словами.
 */
export const chatMessages = {
    textMax: "Текст сообщения не должен превышать 2000 символов!",
    textOrAttachment: "Добавьте текст или вложение!",
    photoPerMessage: "К сообщению можно прикрепить только одно фото!",
    filesPerMessage: "К сообщению можно прикрепить не больше 3 файлов!",
    photoSize: "Фото не должно превышать 10 МБ!",
    fileSize: "Файл не должен превышать 20 МБ!",
    photosPerDialog:
        "В диалоге уже 10 фото-референсов — больше прикрепить нельзя!",
    filesPerDialog: "В диалоге уже 3 файла — больше прикрепить нельзя!",
} as const;

/**
 * Лимиты вложений. Количество считается по диалогу: фото — референсы,
 * их не больше десяти; файлов — не больше трёх. Лимиты сообщения ограничивают
 * одну отправку.
 */
export const ATTACHMENT_LIMITS = {
    photoBytes: 10 * 1024 * 1024,
    fileBytes: 20 * 1024 * 1024,
    photosPerMessage: 1,
    filesPerMessage: 3,
    photosPerDialog: 10,
    filesPerDialog: 3,
} as const;

/** Фото показываются в ленте превью; остальные типы считаются файлами. */
const PHOTO_MIME_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
]);

export function isPhotoFile(file: File): boolean {
    return PHOTO_MIME_TYPES.has(file.type.toLowerCase());
}

/** Ограничения текста: пустое сообщение допустимо только с вложением. */
export const messageSchema = z.object({
    text: z.string().trim().max(2000, chatMessages.textMax),
});
