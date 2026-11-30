import type { MessageRole } from '../../../generated/prisma/enums.js';

/**
 * Поля диалога, которые видит клиент. `user_id` и `client_id` — внутренние:
 * владелец проверяется на сервере, а `client_id` нужен только для повторов.
 */
export type DialogSummary = {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
};

/** Поля сообщения, которые видит клиент. */
export type ChatMessage = {
  id: string;
  role: MessageRole;
  text: string;
  createdAt: Date;
};

/** Диалог вместе с первым сообщением: их создаёт один запрос. */
export type CreatedDialog = {
  dialog: DialogSummary;
  message: ChatMessage;
};

/** Данные первого сообщения; `clientId` защищает создание от повтора. */
export type CreateDialogInput = {
  text: string;
  clientId: string;
};

/** Данные следующего сообщения в уже открытом диалоге. */
export type CreateMessageInput = CreateDialogInput;

/**
 * Результат создания диалога: `replayed` отличает новую запись от повтора с
 * тем же `clientId`. По нему HTTP-слой решает, отдать `201` или `200`.
 */
export type CreateDialogResult = CreatedDialog & { replayed: boolean };

/** Результат отправки сообщения: `replayed` — запись уже была сохранена. */
export type CreateMessageResult = {
  message: ChatMessage;
  replayed: boolean;
};
