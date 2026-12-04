import { afterEach, describe, expect, it, vi } from "vitest";
import {
    attachmentUrl,
    createClientId,
    createDialog,
    deleteDialog,
    listDialogs,
    listMessages,
    sendMessage,
    updateDialog,
} from "../src/entities/chat";
import { ApiHttpError, ApiNetworkError } from "../src/shared/api/api";
import { ValidationError } from "../src/shared/lib/validate";

const dialog = {
    id: "dialog-1",
    title: "Сторис про уход",
    description: "Мягкий тон",
    workType: "STORIES",
    createdAt: "2026-11-30T10:00:00.000Z",
    updatedAt: "2026-11-30T10:00:00.000Z",
};
const message = {
    id: "m-1",
    role: "USER",
    text: "Привет",
    createdAt: "2026-11-30T10:00:00.000Z",
    attachments: [],
};
const clientId = "2f9a3c1e-0000-4000-8000-000000000000";

function file(name: string, type: string, content = "data"): File {
    return new File([content], name, { type });
}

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
        expect(fetchMock.mock.calls[1][0]).toBe(
            "http://localhost:3000/me/dialogs/dialog-1/messages",
        );
    });

    it("создаёт и изменяет диалог с полями формы", async () => {
        vi.stubEnv("VITE_API_URL", "http://localhost:3000");
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(Response.json(dialog, { status: 201 }))
            .mockResolvedValueOnce(Response.json({ ...dialog, title: "Новое" }));
        vi.stubGlobal("fetch", fetchMock);

        await expect(
            createDialog({
                title: "  Сторис про уход  ",
                description: "  Мягкий тон  ",
                workType: "STORIES",
            }),
        ).resolves.toEqual(dialog);

        const [createUrl, createOptions] = fetchMock.mock.calls[0];
        expect(createUrl).toBe("http://localhost:3000/me/dialogs");
        expect(createOptions.method).toBe("POST");
        expect(JSON.parse(createOptions.body)).toEqual({
            title: "Сторис про уход",
            description: "Мягкий тон",
            workType: "STORIES",
        });
        expect(createOptions.headers.get("x-csrf-protection")).toBe("1");

        await updateDialog("dialog-1", {
            title: "Новое",
            description: "",
            workType: "REELS",
        });

        const [updateUrl, updateOptions] = fetchMock.mock.calls[1];
        expect(updateUrl).toBe("http://localhost:3000/me/dialogs/dialog-1");
        expect(updateOptions.method).toBe("PATCH");
        expect(JSON.parse(updateOptions.body)).toEqual({
            title: "Новое",
            description: "",
            workType: "REELS",
        });
    });

    it("отклоняет короткое название без запроса", async () => {
        const fetchMock = vi.fn();
        vi.stubGlobal("fetch", fetchMock);

        await expect(
            createDialog({ title: "аб", description: "", workType: "POST" }),
        ).rejects.toBeInstanceOf(ValidationError);
        await expect(
            updateDialog("dialog-1", {
                title: "б".repeat(61),
                description: "",
                workType: "POST",
            }),
        ).rejects.toBeInstanceOf(ValidationError);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("удаляет диалог", async () => {
        vi.stubEnv("VITE_API_URL", "http://localhost:3000");
        const fetchMock = vi
            .fn()
            .mockResolvedValue(new Response(null, { status: 204 }));
        vi.stubGlobal("fetch", fetchMock);

        await deleteDialog("dialog-1");

        expect(fetchMock).toHaveBeenCalledWith(
            "http://localhost:3000/me/dialogs/dialog-1",
            expect.objectContaining({ method: "DELETE" }),
        );
    });

    it("отправляет текст и вложения формой без ручного Content-Type", async () => {
        vi.stubEnv("VITE_API_URL", "http://localhost:3000");
        const fetchMock = vi.fn().mockResolvedValue(Response.json(message, { status: 201 }));
        vi.stubGlobal("fetch", fetchMock);

        await expect(
            sendMessage("dialog-1", {
                clientId,
                text: "  Привет  ",
                photos: [file("first.png", "image/png"), file("second.png", "image/png")],
                files: [file("brief.pdf", "application/pdf")],
            }),
        ).resolves.toEqual(message);

        const [url, options] = fetchMock.mock.calls[0];
        expect(url).toBe("http://localhost:3000/me/dialogs/dialog-1/messages");
        expect(options.method).toBe("POST");
        expect(options.headers.get("content-type")).toBeNull();
        expect(options.body).toBeInstanceOf(FormData);

        const form = options.body as FormData;
        expect(form.get("text")).toBe("Привет");
        expect(form.get("clientId")).toBe(clientId);
        expect((form.getAll("photo") as File[]).map((photo) => photo.name)).toEqual([
            "first.png", "second.png",
        ]);
        expect((form.getAll("files") as File[]).map((item) => item.name)).toEqual([
            "brief.pdf",
        ]);
    });

    it("разрешает сообщение из одного файла без текста", async () => {
        vi.stubEnv("VITE_API_URL", "http://localhost:3000");
        const fetchMock = vi.fn().mockResolvedValue(Response.json(message));
        vi.stubGlobal("fetch", fetchMock);

        await sendMessage("dialog-1", {
            clientId,
            text: "   ",
            photos: [],
            files: [file("brief.pdf", "application/pdf")],
        });

        const form = fetchMock.mock.calls[0][1].body as FormData;
        expect(form.get("text")).toBeNull();
        expect(form.get("files")).toBeInstanceOf(File);
    });

    it("отклоняет пустое сообщение и длинный текст без запроса", async () => {
        const fetchMock = vi.fn();
        vi.stubGlobal("fetch", fetchMock);

        await expect(
            sendMessage("dialog-1", { clientId, text: "   ", photos: [], files: [] }),
        ).rejects.toBeInstanceOf(ValidationError);
        await expect(
            sendMessage("dialog-1", {
                clientId,
                text: "а".repeat(2001),
                photos: [],
                files: [],
            }),
        ).rejects.toBeInstanceOf(ValidationError);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("сохраняет ошибки HTTP и сети", async () => {
        vi.stubEnv("VITE_API_URL", "http://localhost:3000");
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(
                Response.json({ message: "Диалог не найден!" }, { status: 404 }),
            ),
        );
        await expect(listMessages("foreign")).rejects.toMatchObject({
            status: 404,
            messages: ["Диалог не найден!"],
        } satisfies Partial<ApiHttpError>);

        vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("network")));
        await expect(listDialogs()).rejects.toBeInstanceOf(ApiNetworkError);
    });

    it("строит адрес вложения из VITE_API_URL", () => {
        vi.stubEnv("VITE_API_URL", "http://localhost:3000/");

        expect(attachmentUrl("/me/attachments/1")).toBe(
            "http://localhost:3000/me/attachments/1",
        );
    });

    it("создаёт уникальный UUID для каждой попытки отправки", () => {
        const first = createClientId();

        expect(first).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        );
        expect(createClientId()).not.toBe(first);
    });
});
