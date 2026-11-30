import { describe, expect, it } from "vitest";
import { createAppStore } from "../src/app/store";
import { expireSession, logoutThunk } from "../src/entities/auth";
import {
    loadChatThunk,
    sendMessageThunk,
    startNewDialog,
    type ChatMessage,
    type DialogSummary,
} from "../src/entities/chat";

const dialog: DialogSummary = {
    id: "dialog-1",
    title: "Привет",
    createdAt: "2026-11-30T10:00:00.000Z",
    updatedAt: "2026-11-30T10:00:00.000Z",
};

function message(id: string, text: string): ChatMessage {
    return {
        id,
        role: "USER",
        text,
        createdAt: "2026-11-30T10:00:00.000Z",
    };
}

const first = message("m-1", "Привет");
const second = message("m-2", "Ещё");

function createStore() {
    return createAppStore({ restoreSession: false });
}

function loaded(store: ReturnType<typeof createStore>) {
    store.dispatch(loadChatThunk.pending("load-1"));
    store.dispatch(
        loadChatThunk.fulfilled(
            {
                dialogs: [dialog],
                activeDialogId: dialog.id,
                messages: [first],
                dialogMissing: false,
            },
            "load-1",
        ),
    );
}

describe("состояние диалога", () => {
    it("открывает последний диалог после загрузки", () => {
        const store = createStore();

        loaded(store);

        const chat = store.getState().chat;
        expect(chat.activeDialogId).toBe(dialog.id);
        expect(chat.messages).toEqual([first]);
        expect(chat.requests.load.status).toBe("fulfilled");
    });

    it("запоминает id диалога после первого сообщения и дополняет ленту", () => {
        const store = createStore();
        const input = { dialogId: null, text: "Привет", clientId: "client-1" };

        store.dispatch(sendMessageThunk.pending("send-1", input));
        store.dispatch(
            sendMessageThunk.fulfilled(
                { dialog, message: first },
                "send-1",
                input,
            ),
        );

        expect(store.getState().chat.activeDialogId).toBe(dialog.id);
        expect(store.getState().chat.messages).toEqual([first]);
        expect(store.getState().chat.dialogs[0]).toEqual(dialog);

        const next = {
            dialogId: dialog.id,
            text: "Ещё",
            clientId: "client-2",
        };
        store.dispatch(sendMessageThunk.pending("send-2", next));
        store.dispatch(
            sendMessageThunk.fulfilled(
                { dialog: null, message: second },
                "send-2",
                next,
            ),
        );

        expect(store.getState().chat.messages).toEqual([first, second]);
    });

    it("не дублирует сообщение, которое сервер вернул повтором", () => {
        const store = createStore();
        loaded(store);
        const input = { dialogId: dialog.id, text: "Ещё", clientId: "c-2" };

        store.dispatch(sendMessageThunk.pending("send-1", input));
        store.dispatch(
            sendMessageThunk.fulfilled(
                { dialog: null, message: second },
                "send-1",
                input,
            ),
        );
        // Повтор того же `clientId` возвращает уже сохранённое сообщение.
        store.dispatch(sendMessageThunk.pending("send-2", input));
        store.dispatch(
            sendMessageThunk.fulfilled(
                { dialog: null, message: second },
                "send-2",
                input,
            ),
        );

        expect(store.getState().chat.messages).toEqual([first, second]);
    });

    it("сохраняет ошибку отправки и открытый диалог", () => {
        const store = createStore();
        loaded(store);
        const input = { dialogId: dialog.id, text: "Ещё", clientId: "c-2" };

        store.dispatch(sendMessageThunk.pending("send-1", input));
        store.dispatch(
            sendMessageThunk.rejected(null, "send-1", input, {
                kind: "network",
                message: "Не удалось связаться с сервером",
            }),
        );

        const chat = store.getState().chat;
        expect(chat.requests.send.status).toBe("rejected");
        expect(chat.requests.send.error?.message).toBe(
            "Не удалось связаться с сервером",
        );
        expect(chat.activeDialogId).toBe(dialog.id);
        expect(chat.messages).toEqual([first]);
    });

    it("на потерянном диалоге предлагает начать новый и хранит текст в поле", () => {
        const store = createStore();
        loaded(store);
        const input = { dialogId: dialog.id, text: "Ещё", clientId: "c-2" };

        store.dispatch(sendMessageThunk.pending("send-1", input));
        store.dispatch(
            sendMessageThunk.rejected(null, "send-1", input, {
                kind: "http",
                status: 404,
                message: "Диалог не найден!",
                messages: ["Диалог не найден!"],
            }),
        );

        const chat = store.getState().chat;
        expect(chat.dialogMissing).toBe(true);
        expect(chat.activeDialogId).toBeNull();
        expect(chat.messages).toEqual([]);
        // Ошибку показала лента, повторять тот же запрос не нужно.
        expect(chat.requests.send.status).toBe("idle");

        store.dispatch(startNewDialog());

        expect(store.getState().chat.dialogMissing).toBe(false);
        expect(store.getState().chat.activeDialogId).toBeNull();
    });
});

describe("приватность истории", () => {
    it("очищается при истечении сессии", () => {
        const store = createStore();
        loaded(store);

        store.dispatch(expireSession());

        expect(store.getState().chat.messages).toEqual([]);
        expect(store.getState().chat.dialogs).toEqual([]);
        expect(store.getState().chat.activeDialogId).toBeNull();
    });

    it("очищается при выходе из аккаунта", () => {
        const store = createStore();
        loaded(store);

        store.dispatch(logoutThunk.fulfilled(undefined, "logout-1", undefined));

        expect(store.getState().chat.activeDialogId).toBeNull();
        expect(store.getState().chat.messages).toEqual([]);
    });
});
