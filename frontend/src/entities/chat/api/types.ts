/**
 * Типы повторяют ответы `me/dialogs`. Даты приходят строками ISO, как и в
 * остальном API: `createdAt` и `updatedAt` — строки, а не `Date`.
 */

/** Диалог в списке `GET /me/dialogs`: заголовок берётся из первого сообщения. */
export type DialogSummary = {
    id: string;
    title: string;
    createdAt: string;
    updatedAt: string;
};

/** Роль автора сообщения. Первая итерация создаёт только `USER`. */
export type MessageRole = "USER" | "ASSISTANT";

/** Поля сообщения, которые видит клиент. */
export type ChatMessage = {
    id: string;
    role: MessageRole;
    text: string;
    createdAt: string;
};

/**
 * Тело создания диалога и следующего сообщения. `clientId` — UUID попытки:
 * повтор с тем же значением сервер не записывает второй раз.
 */
export type SendMessageRequest = {
    text: string;
    clientId: string;
};

/** `POST /me/dialogs` возвращает диалог вместе с первым сообщением. */
export type CreateDialogResponse = {
    dialog: DialogSummary;
    message: ChatMessage;
};
