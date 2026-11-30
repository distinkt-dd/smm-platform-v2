import {
    apiRequest,
    requireResponse,
    type JsonValue,
} from "../../../shared/api/api";
import { DIALOGS, dialogMessages } from "../../../shared/api/endpoints";
import { validate, ValidationError } from "../../../shared/lib/validate";
import { messageSchema } from "./message-schema";
import type {
    ChatMessage,
    CreateDialogResponse,
    DialogSummary,
    SendMessageRequest,
} from "./types";

/**
 * UUID попытки отправки. Композер создаёт его один раз на текст и
 * переиспользует при повторе: сервер узнаёт повтор и не пишет дубль.
 */
export function createClientId(): string {
    return globalThis.crypto.randomUUID();
}

/**
 * Тело запроса после локальной проверки текста. `clientId` приходит готовым:
 * от него зависит защита от повтора, поэтому API его не пересоздаёт.
 */
function toBody(data: SendMessageRequest): JsonValue {
    const result = validate(messageSchema, data);
    if (!result.success) throw new ValidationError(result.errors);

    return { text: result.data.text, clientId: data.clientId };
}

export function listDialogs(): Promise<DialogSummary[]> {
    return requireResponse(
        apiRequest<DialogSummary[]>(DIALOGS, { method: "GET" }),
    );
}

export function listMessages(dialogId: string): Promise<ChatMessage[]> {
    return requireResponse(
        apiRequest<ChatMessage[]>(dialogMessages(dialogId), { method: "GET" }),
    );
}

/** `POST /me/dialogs`: создаёт диалог вместе с первым сообщением. */
export async function createDialog(
    data: SendMessageRequest,
): Promise<CreateDialogResponse> {
    const body = toBody(data);

    return requireResponse(
        apiRequest<CreateDialogResponse>(DIALOGS, {
            method: "POST",
            body,
        }),
    );
}

/** `POST /me/dialogs/:id/messages`: добавляет сообщение в открытый диалог. */
export async function addMessage(
    dialogId: string,
    data: SendMessageRequest,
): Promise<ChatMessage> {
    const body = toBody(data);

    return requireResponse(
        apiRequest<ChatMessage>(dialogMessages(dialogId), {
            method: "POST",
            body,
        }),
    );
}
