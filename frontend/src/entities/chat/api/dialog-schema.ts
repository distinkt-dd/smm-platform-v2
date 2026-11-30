import { z } from "zod";

/**
 * Тексты повторяют сообщения `CreateDialogDto` и `UpdateDialogDto` на backend:
 * форма проверяет данные локально теми же словами, что вернул бы сервер.
 */
export const dialogFormMessages = {
    titleMin: "Название диалога не должно быть меньше 3 символов!",
    titleMax: "Название диалога не должно превышать 60 символов!",
    descriptionMax: "Описание диалога не должно превышать 500 символов!",
} as const;

/**
 * Правила формы диалога: название 3–60 после `trim`, описание до 500 и
 * тип работы из перечисления. Пустое описание допустимо.
 */
export const dialogSchema = z.object({
    title: z
        .string()
        .trim()
        .min(3, dialogFormMessages.titleMin)
        .max(60, dialogFormMessages.titleMax),
    description: z
        .string()
        .trim()
        .max(500, dialogFormMessages.descriptionMax),
    workType: z.enum(["POST", "STORIES", "REELS"]),
});
