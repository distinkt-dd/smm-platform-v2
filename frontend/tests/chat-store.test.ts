import { describe, expect, it } from "vitest";
import { createAppStore } from "../src/app/store";
import { expireSession, logoutThunk } from "../src/entities/auth";
import {
    createDialogThunk,
    loadChatThunk,
    openDialogThunk,
    removeDialogThunk,
    sendMessageThunk,
    updateDialogThunk,
    type ChatMessage,
    type DialogSummary,
} from "../src/entities/chat";

const dialog: DialogSummary = {
    id: "dialog-1",
    title: "Сторис про уход",
    description: "Мягкий тон",
    workType: "STORIES",
    createdAt: "2026-11-30T10:00:00.000Z",
    updatedAt: "2026-11-30T10:00:00.000Z",
};
const secondDialog: DialogSummary = {
    ...dialog,
    id: "dialog-2",
    title: "Рилс про уход",
    workType: "REELS",
};

function message(id: string, text: string): ChatMessage {
    return {
        id,
        role: "USER",
        text,
        createdAt: "2026-11-30T10:00:00.000Z",
        attachments: [],
    };
}

const first = message("m-1", "Привет");
const second = message("m-2", "Ещё");

const dialogValues = {
    title: "Сторис про уход",
    description: "Мягкий тон",
    workType: "STORIES" as const,
};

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

    it("после создания диалога открывает его с пустой лентой", () => {
        const store = createStore();
        loaded(store);

        store.dispatch(createDialogThunk.pending("create-1", dialogValues));
        store.dispatch(
            createDialogThunk.fulfilled(secondDialog, "create-1", dialogValues),
        );

        const chat = store.getState().chat;
        expect(chat.dialogs.map((item) => item.id)).toEqual([
            secondDialog.id,
            dialog.id,
        ]);
        expect(chat.activeDialogId).toBe(secondDialog.id);
        expect(chat.messages).toEqual([]);
        expect(chat.requests.create.status).toBe("fulfilled");
    });

    it("заменяет изменённый диалог в списке", () => {
        const store = createStore();
        loaded(store);
        const values = { ...dialogValues, title: "Новое название" };

        store.dispatch(
            updateDialogThunk.pending("update-1", {
                dialogId: dialog.id,
                values,
            }),
        );
        store.dispatch(
            updateDialogThunk.fulfilled(
                { ...dialog, title: "Новое название" },
                "update-1",
                { dialogId: dialog.id, values },
            ),
        );

        expect(store.getState().chat.dialogs[0].title).toBe("Новое название");
    });

    it("после удаления снимает открытый диалог", () => {
        const store = createStore();
        loaded(store);

        store.dispatch(removeDialogThunk.pending("delete-1", { dialogId: dialog.id }));
        store.dispatch(
            removeDialogThunk.fulfilled(dialog.id, "delete-1", {
                dialogId: dialog.id,
            }),
        );

        const chat = store.getState().chat;
        expect(chat.dialogs).toEqual([]);
        expect(chat.activeDialogId).toBeNull();
        expect(chat.messages).toEqual([]);
    });

    it("открывает выбранный диалог из списка", () => {
        const store = createStore();
        loaded(store);

        store.dispatch(openDialogThunk.pending("open-1", { dialogId: secondDialog.id }));
        store.dispatch(
            openDialogThunk.fulfilled(
                { dialogId: secondDialog.id, messages: [second] },
                "open-1",
                { dialogId: secondDialog.id },
            ),
        );

        expect(store.getState().chat.activeDialogId).toBe(secondDialog.id);
        expect(store.getState().chat.messages).toEqual([second]);
    });

    it("на потерянном диалоге убирает его из списка", () => {
        const store = createStore();
        loaded(store);

        store.dispatch(openDialogThunk.pending("open-2", { dialogId: dialog.id }));
        store.dispatch(
            openDialogThunk.rejected(null, "open-2", { dialogId: dialog.id }, {
                kind: "http",
                status: 404,
                message: "Диалог не найден!",
                messages: ["Диалог не найден!"],
            }),
        );

        const chat = store.getState().chat;
        expect(chat.dialogs).toEqual([]);
        expect(chat.activeDialogId).toBeNull();
        expect(chat.dialogMissing).toBe(true);
    });

    it("дополняет ленту сообщением и поднимает диалог", () => {
        const store = createStore();
        loaded(store);
        const payload = {
            dialogId: dialog.id,
            clientId: "client-1",
            text: "Ещё",
            photos: [],
            files: [],
        };

        store.dispatch(sendMessageThunk.pending("send-1", payload));
        store.dispatch(sendMessageThunk.fulfilled(second, "send-1", payload));

        expect(store.getState().chat.messages).toEqual([first, second]);

        // Повтор с тем же `clientId` возвращает то же сообщение — без дубля.
        store.dispatch(sendMessageThunk.pending("send-2", payload));
        store.dispatch(sendMessageThunk.fulfilled(second, "send-2", payload));

        expect(store.getState().chat.messages).toEqual([first, second]);
    });

    it("сохраняет ошибку отправки и открытый диалог", () => {
        const store = createStore();
        loaded(store);
        const payload = {
            dialogId: dialog.id,
            clientId: "client-1",
            text: "Ещё",
            photos: [],
            files: [],
        };

        store.dispatch(sendMessageThunk.pending("send-1", payload));
        store.dispatch(
            sendMessageThunk.rejected(null, "send-1", payload, {
                kind: "network",
                message: "Не удалось связаться с сервером",
            }),
        );

        const chat = store.getState().chat;
        expect(chat.requests.send.status).toBe("rejected");
        expect(chat.activeDialogId).toBe(dialog.id);
        expect(chat.messages).toEqual([first]);
    });

    it("на потерянном при отправке диалоге очищает ленту", () => {
        const store = createStore();
        loaded(store);
        const payload = {
            dialogId: dialog.id,
            clientId: "client-1",
            text: "Ещё",
            photos: [],
            files: [],
        };

        store.dispatch(sendMessageThunk.pending("send-1", payload));
        store.dispatch(
            sendMessageThunk.rejected(null, "send-1", payload, {
                kind: "http",
                status: 404,
                message: "Диалог не найден!",
                messages: ["Диалог не найден!"],
            }),
        );

        const chat = store.getState().chat;
        expect(chat.dialogs).toEqual([]);
        expect(chat.activeDialogId).toBeNull();
        expect(chat.dialogMissing).toBe(true);
        expect(chat.requests.send.status).toBe("idle");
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
