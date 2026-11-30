import { createAsyncThunk } from "@reduxjs/toolkit";
import { ApiHttpError, ApiNetworkError } from "../../../../shared/api/api";
import { ValidationError } from "../../../../shared/lib/validate";
import {
    createDialog,
    deleteDialog,
    listDialogs,
    listMessages,
    sendMessage,
    updateDialog,
} from "../../api/chat-api";
import type {
    ChatMessage,
    DialogRequest,
    DialogSummary,
    SendMessageRequest,
} from "../../api/types";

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
 * экран предлагает создать новый, а не показывает ошибку загрузки.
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

/** Открывает выбранный диалог из списка и заменяет историю. */
export type OpenDialogResult = {
    dialogId: string;
    messages: ChatMessage[];
};

export const openDialogThunk = createChatThunk<
    OpenDialogResult,
    { dialogId: string }
>("chat/open", async ({ dialogId }, { rejectWithValue }) => {
    try {
        return { dialogId, messages: await listMessages(dialogId) };
    } catch (error) {
        return rejectWithValue(toRequestError(error));
    }
});

export const createDialogThunk = createChatThunk<DialogSummary, DialogRequest>(
    "chat/create",
    async (values, { rejectWithValue }) => {
        try {
            return await createDialog(values);
        } catch (error) {
            return rejectWithValue(toRequestError(error));
        }
    },
);

export const updateDialogThunk = createChatThunk<
    DialogSummary,
    { dialogId: string; values: DialogRequest }
>("chat/update", async ({ dialogId, values }, { rejectWithValue }) => {
    try {
        return await updateDialog(dialogId, values);
    } catch (error) {
        return rejectWithValue(toRequestError(error));
    }
});

export const removeDialogThunk = createChatThunk<string, { dialogId: string }>(
    "chat/delete",
    async ({ dialogId }, { rejectWithValue }) => {
        try {
            await deleteDialog(dialogId);
            return dialogId;
        } catch (error) {
            return rejectWithValue(toRequestError(error));
        }
    },
);

/** Отправляет текст и вложения в открытый диалог. */
export const sendMessageThunk = createChatThunk<
    ChatMessage,
    { dialogId: string } & SendMessageRequest
>("chat/send", async ({ dialogId, ...data }, { rejectWithValue }) => {
    try {
        return await sendMessage(dialogId, data);
    } catch (error) {
        return rejectWithValue(toRequestError(error));
    }
});
