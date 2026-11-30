import { afterEach, describe, expect, it, vi } from "vitest";
import {
    addMessage,
    createClientId,
    createDialog,
    listDialogs,
    listMessages,
} from "../src/entities/chat";
import { ApiHttpError, ApiNetworkError } from "../src/shared/api/api";
import { ValidationError } from "../src/shared/lib/validate";

const dialog = {
    id: "dialog-1",
    title: "Привет",
    createdAt: "2026-11-30T10:00:00.000Z",
    updatedAt: "2026-11-30T10:00:00.000Z",
};
const message = {
    id: "m-1",
    role: "USER",
    text: "Привет",
    createdAt: "2026-11-30T10:00:00.000Z",
};
const clientId = "2f9a3c1e-0000-4000-8000-000000000000";

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe("chat API", () => {
    it("читает диалоги и историю по путям контракта", async () => {
        vi.stubEnv("VITE_API_URL", "http://localhost:3000");
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(Response.json([dialog]))
            .mockResolvedValueOnce(Response.json([message]));
        vi.stubGlobal("fetch", fetchMock);

        await expect(listDialogs()).resolves.toEqual([dialog]);
        await expect(listMessages("dialog-1")).resolves.toEqual([message]);

        const [dialogsUrl, dialogsOptions] = fetchMock.mock.calls[0];
        expect(dialogsUrl).toBe("http://localhost:3000/me/dialogs");
        expect(dialogsOptions.method).toBe("GET");
        const [messagesUrl] = fetchMock.mock.calls[1];
        expect(messagesUrl).toBe(
            "http://localhost:3000/me/dialogs/dialog-1/messages",
        );
    });

    it("создаёт диалог и добавляет сообщение с clientId попытки", async () => {
        vi.stubEnv("VITE_API_URL", "http://localhost:3000");
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(Response.json({ dialog, message }))
            .mockResolvedValueOnce(Response.json({ ...message, id: "m-2" }));
        vi.stubGlobal("fetch", fetchMock);

        await expect(
            createDialog({ text: "  Привет  ", clientId }),
        ).resolves.toEqual({ dialog, message });
        await expect(
            addMessage("dialog-1", { text: "Ещё", clientId }),
        ).resolves.toEqual({ ...message, id: "m-2" });

        const [createUrl, createOptions] = fetchMock.mock.calls[0];
        expect(createUrl).toBe("http://localhost:3000/me/dialogs");
        expect(createOptions.method).toBe("POST");
        expect(JSON.parse(createOptions.body)).toEqual({
            text: "Привет",
            clientId,
        });
        expect(createOptions.headers.get("x-csrf-protection")).toBe("1");

        const [addUrl, addOptions] = fetchMock.mock.calls[1];
        expect(addUrl).toBe(
            "http://localhost:3000/me/dialogs/dialog-1/messages",
        );
        expect(JSON.parse(addOptions.body)).toEqual({
            text: "Ещё",
            clientId,
        });
    });

    it("принимает текст длиной ровно 2000 символов", async () => {
        vi.stubEnv("VITE_API_URL", "http://localhost:3000");
        const fetchMock = vi.fn().mockResolvedValue(Response.json({ dialog, message }));
        vi.stubGlobal("fetch", fetchMock);

        await expect(
            createDialog({ text: "a".repeat(2000), clientId }),
        ).resolves.toBeTruthy();
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it.each(["", "   ", "\n\t ", "a".repeat(2001)])(
        "отклоняет пустой или слишком длинный текст без запроса",
        async (text) => {
            const fetchMock = vi.fn();
            vi.stubGlobal("fetch", fetchMock);

            await expect(
                createDialog({ text, clientId }),
            ).rejects.toBeInstanceOf(ValidationError);
            await expect(
                addMessage("dialog-1", { text, clientId }),
            ).rejects.toBeInstanceOf(ValidationError);
            expect(fetchMock).not.toHaveBeenCalled();
        },
    );

    it("сохраняет ошибки HTTP и сети", async () => {
        vi.stubEnv("VITE_API_URL", "http://localhost:3000");
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(
                Response.json(
                    { message: "Диалог не найден!" },
                    { status: 404 },
                ),
            ),
        );
        await expect(listMessages("foreign")).rejects.toMatchObject({
            status: 404,
            messages: ["Диалог не найден!"],
        } satisfies Partial<ApiHttpError>);

        vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("network")));
        await expect(listDialogs()).rejects.toBeInstanceOf(ApiNetworkError);
    });

    it("создаёт уникальный UUID для каждой попытки отправки", () => {
        const first = createClientId();

        expect(first).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        );
        expect(createClientId()).not.toBe(first);
    });
});
