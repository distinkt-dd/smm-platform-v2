import { createAsyncThunk } from "@reduxjs/toolkit";
import { ApiHttpError, ApiNetworkError } from "../../../../shared/api/api";
import { ValidationError } from "../../../../shared/lib/validate";
import {
    addMessage,
    createDialog,
    listDialogs,
    listMessages,
} from "../../api/chat-api";
import type { ChatMessage, DialogSummary } from "../../api/types";

export type ChatRequestError =
    | { kind: "validation"; message: string; fields: Record<string, string> }
    | { kind: "http"; message: string; status: number; messages: string[] }
    | { kind: "network"; message: string }
    | { kind: "unknown"; message: string };

function toRequestError(error: unknown): ChatRequestError {
    if (error instanceof ValidationError)
        return {
            kind: "validation",
            message: error.message,
            fields: error.errors,
        };
    if (error instanceof ApiHttpError)
        return {
            kind: "http",
            message: error.message,
            status: error.status,
            messages: error.messages,
        };
    if (error instanceof ApiNetworkError)
        return { kind: "network", message: error.message };
    return {
        kind: "unknown",
        message: error instanceof Error ? error.message : "Неизвестная ошибка",
    };
}

const createChatThunk = createAsyncThunk.withTypes<{
    rejectValue: ChatRequestError;
}>();

/**
 * Что показать после загрузки экрана: список диалогов, открытый последний
 * диалог и его история. `dialogMissing` — последний диалог успели удалить:
 * экран предлагает начать новый, а не показывает ошибку загрузки.
 */
export type LoadChatResult = {
    dialogs: DialogSummary[];
    activeDialogId: string | null;
    messages: ChatMessage[];
    dialogMissing: boolean;
};

/**
 * Открывает последний диалог пользователя (первый в `GET /me/dialogs`).
 * Пустой список — это пустое состояние, а не ошибка.
 */
export const loadChatThunk = createChatThunk<LoadChatResult, void>(
    "chat/load",
    async (_, { rejectWithValue }) => {
        try {
            const dialogs = await listDialogs();
            const active = dialogs[0];

            if (!active) {
                return {
                    dialogs,
                    activeDialogId: null,
                    messages: [],
                    dialogMissing: false,
                };
            }

            try {
                const messages = await listMessages(active.id);

                return {
                    dialogs,
                    activeDialogId: active.id,
                    messages,
                    dialogMissing: false,
                };
            } catch (error) {
                // Диалог исчез между запросами: истории нет, но список диалогов
                // уже получен — экран остаётся рабочим.
                if (error instanceof ApiHttpError && error.status === 404) {
                    return {
                        dialogs,
                        activeDialogId: null,
                        messages: [],
                        dialogMissing: true,
                    };
                }

                throw error;
            }
        } catch (error) {
            return rejectWithValue(toRequestError(error));
        }
    },
);

/** Данные отправки: открытый диалог (`null` — первый) и UUID попытки. */
export type SendMessageInput = {
    dialogId: string | null;
    text: string;
    clientId: string;
};

/**
 * Результат отправки. Новый диалог приходит целиком — им начинается лента;
 * для следующего сообщения возвращается только оно.
 */
export type SendMessageResult = {
    dialog: DialogSummary | null;
    message: ChatMessage;
};

/**
 * Отправляет текст в открытый диалог или создаёт новый вместе с первым
 * сообщением. Решение о маршруте принимает вызывающий код: экран берёт `id`
 * диалога из состояния.
 */
export const sendMessageThunk = createChatThunk<
    SendMessageResult,
    SendMessageInput
>("chat/send", async ({ dialogId, text, clientId }, { rejectWithValue }) => {
    try {
        if (dialogId === null) {
            const { dialog, message } = await createDialog({ text, clientId });

            return { dialog, message };
        }

        const message = await addMessage(dialogId, { text, clientId });

        return { dialog: null, message };
    } catch (error) {
        return rejectWithValue(toRequestError(error));
    }
});
