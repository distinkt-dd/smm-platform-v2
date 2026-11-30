import isLength from "validator/lib/isLength";
import { z } from "zod";

/**
 * Тексты повторяют сообщения `CreateMessageDto` на backend: композер
 * проверяет текст локально теми же словами, что вернул бы сервер.
 */
export const chatMessages = {
    textEmpty: "Текст сообщения не должен быть пустым!",
    textMax: "Текст сообщения не должен превышать 2000 символов!",
} as const;

/**
 * Ограничения DTO: текст обрезается по краям до проверки длины, поэтому
 * сообщение из одних пробелов отклоняется как пустое, а внутренние переносы
 * строк сохраняются.
 */
export const messageSchema = z.object({
    text: z
        .string()
        .trim()
        .refine(
            (value) => isLength(value, { min: 1 }),
            chatMessages.textEmpty,
        )
        .refine(
            (value) => isLength(value, { max: 2000 }),
            chatMessages.textMax,
        ),
});
