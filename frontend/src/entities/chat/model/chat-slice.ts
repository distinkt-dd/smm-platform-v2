import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ChatMessage, DialogSummary } from "../api/types";
import {
    createDialogThunk,
    loadChatThunk,
    openDialogThunk,
    removeDialogThunk,
    sendMessageThunk,
    updateDialogThunk,
    type ChatRequestError,
} from "./thunks/chat-thunks";

type RequestState = {
    status: "idle" | "pending" | "fulfilled" | "rejected";
    error: ChatRequestError | null;
    requestId: string | null;
};

const initialRequest = (): RequestState => ({
    status: "idle",
    error: null,
    requestId: null,
});

export const createInitialChatState = () => ({
    /** Все диалоги владельца, последний изменённый первым — как отдаёт сервер. */
    dialogs: [] as DialogSummary[],
    /** Открытый диалог; `null` — ни один не выбран или он удалён. */
    activeDialogId: null as string | null,
    /** История открытого диалога в порядке сервера: от старых к новым. */
    messages: [] as ChatMessage[],
    /** Открытый диалог не найден на сервере: экран предлагает создать новый. */
    dialogMissing: false,
    requests: {
        /** Загрузка экрана и переход между диалогами. */
        load: initialRequest(),
        send: initialRequest(),
        create: initialRequest(),
        update: initialRequest(),
        delete: initialRequest(),
    },
});

const chatSlice = createSlice({
    name: "chat",
    initialState: createInitialChatState(),
    reducers: {
        replaceMessage(
            state,
            action: PayloadAction<{ dialogId: string; message: ChatMessage }>,
        ) {
            const { dialogId, message } = action.payload;
            if (state.activeDialogId !== dialogId) return;
            const index = state.messages.findIndex(({ id }) => id === message.id);
            if (index >= 0) state.messages[index] = message;
        },
        addGeneratedMessage(
            state,
            action: PayloadAction<{ dialogId: string; message: ChatMessage }>,
        ) {
            const { dialogId, message } = action.payload;
            if (
                state.activeDialogId === dialogId &&
                !state.messages.some(({ id }) => id === message.id)
            ) {
                state.messages.push(message);
                state.messages.sort(
                    (a, b) =>
                        a.createdAt.localeCompare(b.createdAt) ||
                        a.id.localeCompare(b.id),
                );
            }
        },
        /** История принадлежит пользователю: при выходе и `401` она очищается. */
        resetChat: () => createInitialChatState(),
        /** Ошибка закрытой формы не должна висеть на следующем открытии. */
        clearDialogForm(state, action: PayloadAction<"create" | "update">) {
            state.requests[action.payload] = initialRequest();
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(loadChatThunk.pending, (state, action) => {
                state.requests.load = {
                    status: "pending",
                    error: null,
                    requestId: action.meta.requestId,
                };
            })
            .addCase(loadChatThunk.fulfilled, (state, action) => {
                if (state.requests.load.requestId !== action.meta.requestId)
                    return;
                state.dialogs = action.payload.dialogs;
                state.activeDialogId = action.payload.activeDialogId;
                state.messages = action.payload.messages;
                state.dialogMissing = action.payload.dialogMissing;
                state.requests.load = {
                    status: "fulfilled",
                    error: null,
                    requestId: null,
                };
            })
            .addCase(loadChatThunk.rejected, (state, action) => {
                if (state.requests.load.requestId !== action.meta.requestId)
                    return;
                state.requests.load = {
                    status: "rejected",
                    error: action.payload ?? {
                        kind: "unknown",
                        message: action.error.message ?? "Неизвестная ошибка",
                    },
                    requestId: null,
                };
            })
            .addCase(openDialogThunk.pending, (state, action) => {
                state.requests.load = {
                    status: "pending",
                    error: null,
                    requestId: action.meta.requestId,
                };
            })
            .addCase(openDialogThunk.fulfilled, (state, action) => {
                if (state.requests.load.requestId !== action.meta.requestId)
                    return;
                state.activeDialogId = action.payload.dialogId;
                state.messages = action.payload.messages;
                state.dialogMissing = false;
                state.requests.load = {
                    status: "fulfilled",
                    error: null,
                    requestId: null,
                };
            })
            .addCase(openDialogThunk.rejected, (state, action) => {
                if (state.requests.load.requestId !== action.meta.requestId)
                    return;
                const error = action.payload ?? {
                    kind: "unknown" as const,
                    message: action.error.message ?? "Неизвестная ошибка",
                };

                if (error.kind === "http" && error.status === 404) {
                    // Диалог удалили в другом окне: убираем его из списка и
                    // показываем пустое состояние с подсказкой.
                    state.dialogs = state.dialogs.filter(
                        (dialog) => dialog.id !== action.meta.arg.dialogId,
                    );
                    state.activeDialogId = null;
                    state.messages = [];
                    state.dialogMissing = true;
                    state.requests.load = initialRequest();
                    return;
                }

                state.requests.load = {
                    status: "rejected",
                    error,
                    requestId: null,
                };
            })
            .addCase(createDialogThunk.pending, (state, action) => {
                state.requests.create = {
                    status: "pending",
                    error: null,
                    requestId: action.meta.requestId,
                };
            })
            .addCase(createDialogThunk.fulfilled, (state, action) => {
                if (state.requests.create.requestId !== action.meta.requestId)
                    return;
                state.dialogs = [
                    action.payload,
                    ...state.dialogs.filter(
                        (dialog) => dialog.id !== action.payload.id,
                    ),
                ];
                state.activeDialogId = action.payload.id;
                state.messages = [];
                state.dialogMissing = false;
                state.requests.create = {
                    status: "fulfilled",
                    error: null,
                    requestId: null,
                };
            })
            .addCase(createDialogThunk.rejected, (state, action) => {
                if (state.requests.create.requestId !== action.meta.requestId)
                    return;
                state.requests.create = {
                    status: "rejected",
                    error: action.payload ?? {
                        kind: "unknown",
                        message: action.error.message ?? "Неизвестная ошибка",
                    },
                    requestId: null,
                };
            })
            .addCase(updateDialogThunk.pending, (state, action) => {
                state.requests.update = {
                    status: "pending",
                    error: null,
                    requestId: action.meta.requestId,
                };
            })
            .addCase(updateDialogThunk.fulfilled, (state, action) => {
                if (state.requests.update.requestId !== action.meta.requestId)
                    return;
                state.dialogs = state.dialogs.map((dialog) =>
                    dialog.id === action.payload.id ? action.payload : dialog,
                );
                state.requests.update = {
                    status: "fulfilled",
                    error: null,
                    requestId: null,
                };
            })
            .addCase(updateDialogThunk.rejected, (state, action) => {
                if (state.requests.update.requestId !== action.meta.requestId)
                    return;
                state.requests.update = {
                    status: "rejected",
                    error: action.payload ?? {
                        kind: "unknown",
                        message: action.error.message ?? "Неизвестная ошибка",
                    },
                    requestId: null,
                };
            })
            .addCase(removeDialogThunk.pending, (state, action) => {
                state.requests.delete = {
                    status: "pending",
                    error: null,
                    requestId: action.meta.requestId,
                };
            })
            .addCase(removeDialogThunk.fulfilled, (state, action) => {
                if (state.requests.delete.requestId !== action.meta.requestId)
                    return;
                state.dialogs = state.dialogs.filter(
                    (dialog) => dialog.id !== action.payload,
                );
                if (state.activeDialogId === action.payload) {
                    state.activeDialogId = null;
                    state.messages = [];
                }
                state.requests.delete = {
                    status: "fulfilled",
                    error: null,
                    requestId: null,
                };
            })
            .addCase(removeDialogThunk.rejected, (state, action) => {
                if (state.requests.delete.requestId !== action.meta.requestId)
                    return;
                state.requests.delete = {
                    status: "rejected",
                    error: action.payload ?? {
                        kind: "unknown",
                        message: action.error.message ?? "Неизвестная ошибка",
                    },
                    requestId: null,
                };
            })
            .addCase(sendMessageThunk.pending, (state, action) => {
                state.requests.send = {
                    status: "pending",
                    error: null,
                    requestId: action.meta.requestId,
                };
            })
            .addCase(sendMessageThunk.fulfilled, (state, action) => {
                if (state.requests.send.requestId !== action.meta.requestId)
                    return;

                // Повтор с тем же `clientId` возвращает уже сохранённое
                // сообщение: проверяем `id`, чтобы не показать его дважды.
                if (
                    !state.messages.some(
                        (message) => message.id === action.payload.id,
                    )
                )
                    state.messages.push(action.payload);

                // Диалог с новым сообщением стал последним в списке.
                const index = state.dialogs.findIndex(
                    (dialog) => dialog.id === state.activeDialogId,
                );
                if (index > 0) {
                    const [active] = state.dialogs.splice(index, 1);
                    state.dialogs.unshift(active);
                }

                state.dialogMissing = false;
                state.requests.send = {
                    status: "fulfilled",
                    error: null,
                    requestId: null,
                };
            })
            .addCase(sendMessageThunk.rejected, (state, action) => {
                if (state.requests.send.requestId !== action.meta.requestId)
                    return;
                const error = action.payload ?? {
                    kind: "unknown" as const,
                    message: action.error.message ?? "Неизвестная ошибка",
                };

                if (error.kind === "http" && error.status === 404) {
                    // Диалога больше нет: убираем его из списка, экран
                    // предложит создать новый. Текст и файлы остаются в форме.
                    state.dialogs = state.dialogs.filter(
                        (dialog) => dialog.id !== state.activeDialogId,
                    );
                    state.activeDialogId = null;
                    state.messages = [];
                    state.dialogMissing = true;
                    state.requests.send = initialRequest();
                    return;
                }

                state.requests.send = {
                    status: "rejected",
                    error,
                    requestId: null,
                };
            });
    },
});

export const { addGeneratedMessage, clearDialogForm, replaceMessage, resetChat } =
    chatSlice.actions;
export const chatReducer = chatSlice.reducer;
