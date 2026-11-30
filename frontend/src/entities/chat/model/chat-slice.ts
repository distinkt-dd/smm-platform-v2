import { createSlice } from "@reduxjs/toolkit";
import type { ChatMessage, DialogSummary } from "../api/types";
import {
    loadChatThunk,
    sendMessageThunk,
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
    /** Открытый диалог; `null` — следующая отправка создаст новый. */
    activeDialogId: null as string | null,
    /** История открытого диалога в порядке сервера: от старых к новым. */
    messages: [] as ChatMessage[],
    /** Последний диалог не найден: экран предлагает начать новый. */
    dialogMissing: false,
    requests: {
        load: initialRequest(),
        send: initialRequest(),
    },
});

const chatSlice = createSlice({
    name: "chat",
    initialState: createInitialChatState(),
    reducers: {
        /**
         * Отказывается от потерянного диалога: следующий отправленный текст
         * создаёт новый. Введённый текст живёт в композере и остаётся на месте.
         */
        startNewDialog(state) {
            state.activeDialogId = null;
            state.messages = [];
            state.dialogMissing = false;
            state.requests.send = initialRequest();
        },
        /** История принадлежит пользователю: при выходе и `401` она очищается. */
        resetChat: () => createInitialChatState(),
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
                const { dialog, message } = action.payload;

                if (dialog) {
                    // Первое сообщение: диалог создан вместе с ним, лента
                    // начинается с этого сообщения.
                    state.activeDialogId = dialog.id;
                    state.dialogs = [
                        dialog,
                        ...state.dialogs.filter((item) => item.id !== dialog.id),
                    ];
                    state.messages = [message];
                } else {
                    // Повтор с тем же `clientId` возвращает уже сохранённое
                    // сообщение: проверяем `id`, чтобы не показать его дважды.
                    if (
                        !state.messages.some((item) => item.id === message.id)
                    )
                        state.messages.push(message);

                    // Диалог с новым сообщением стал последним в списке.
                    const index = state.dialogs.findIndex(
                        (item) => item.id === state.activeDialogId,
                    );
                    if (index > 0) {
                        const [active] = state.dialogs.splice(index, 1);
                        state.dialogs.unshift(active);
                    }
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
                    // Диалога больше нет: экран сообщает об этом сам, а
                    // следующая отправка создаст новый диалог. Ошибку поля
                    // здесь не показываем, чтобы не дублировать сообщение.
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

export const { resetChat, startNewDialog } = chatSlice.actions;
export const chatReducer = chatSlice.reducer;
