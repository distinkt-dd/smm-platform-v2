import {
    apiRequest,
    apiUrl,
    requireResponse,
    type JsonValue,
} from "../../../shared/api/api";
import {
    attachmentPath,
    DIALOGS,
    dialogMessages,
    dialogPath,
} from "../../../shared/api/endpoints";
import { validate, ValidationError } from "../../../shared/lib/validate";
import { dialogSchema } from "./dialog-schema";
import { chatMessages, messageSchema } from "./message-schema";
import type {
    ChatMessage,
    DialogRequest,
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

/** Адрес вложения: путь из ответа API и адрес backend из окружения. */
export function attachmentUrl(path: string): string {
    return apiUrl(path);
}

/**
 * Тело диалога после локальной проверки. Форма отправляет все три поля:
 * пустое описание очищает его при изменении.
 */
function toDialogBody(values: DialogRequest): JsonValue {
    const result = validate(dialogSchema, values);
    if (!result.success) throw new ValidationError(result.errors);

    return {
        title: result.data.title,
        description: result.data.description,
        workType: result.data.workType,
    };
}

export function listDialogs(): Promise<DialogSummary[]> {
    return requireResponse(
        apiRequest<DialogSummary[]>(DIALOGS, { method: "GET" }),
    );
}

export async function createDialog(
    values: DialogRequest,
): Promise<DialogSummary> {
    const body = toDialogBody(values);

    return requireResponse(
        apiRequest<DialogSummary>(DIALOGS, { method: "POST", body }),
    );
}

export async function updateDialog(
    dialogId: string,
    values: DialogRequest,
): Promise<DialogSummary> {
    const body = toDialogBody(values);

    return requireResponse(
        apiRequest<DialogSummary>(dialogPath(dialogId), {
            method: "PATCH",
            body,
        }),
    );
}

export async function deleteDialog(dialogId: string): Promise<void> {
    await apiRequest(dialogPath(dialogId), { method: "DELETE" });
}

export function updateMessage(
    dialogId: string,
    messageId: string,
    text: string,
): Promise<ChatMessage> {
    return requireResponse(
        apiRequest<ChatMessage>(`${dialogMessages(dialogId)}/${messageId}`, {
            method: "PATCH",
            body: { text },
        }),
    );
}

export function listMessages(dialogId: string): Promise<ChatMessage[]> {
    return requireResponse(
        apiRequest<ChatMessage[]>(dialogMessages(dialogId), { method: "GET" }),
    );
}

/**
 * `POST /me/dialogs/:id/messages` с формой: текст необязателен, если
 * приложено фото или файлы.
 */
export async function sendMessage(
    dialogId: string,
    data: SendMessageRequest,
): Promise<ChatMessage> {
    const result = validate(messageSchema, { text: data.text });
    if (!result.success) throw new ValidationError(result.errors);

    const text = result.data.text;
    const attachments = [...data.photos, ...data.files].filter(
        (file): file is File => file instanceof File,
    );

    if (text === "" && attachments.length === 0)
        throw new ValidationError({ text: chatMessages.textOrAttachment });

    const form = new FormData();
    form.set("clientId", data.clientId);
    if (text !== "") form.set("text", text);
    for (const photo of data.photos) form.append("photo", photo);
    for (const file of data.files) form.append("files", file);

    return requireResponse(
        apiRequest<ChatMessage>(dialogMessages(dialogId), {
            method: "POST",
            body: form,
        }),
    );
}

/** Адрес вложения по его `id`, если в ответе был только идентификатор. */
export function attachmentPathById(attachmentId: string): string {
    return attachmentPath(attachmentId);
}

export function transcribeAudio(
    audio: Blob,
    signal: AbortSignal,
): Promise<{ text: string }> {
    const body = new FormData();
    body.set("file", audio, "recording");
    return requireResponse(
        apiRequest<{ text: string }>(DIALOGS + "/transcription", {
            method: "POST",
            body,
            signal,
        }),
    );
}
