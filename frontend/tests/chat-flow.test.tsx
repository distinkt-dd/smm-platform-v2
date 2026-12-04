// @vitest-environment jsdom
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
    within,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "../src/App";
import { createAppStore } from "../src/app/store";
import type { ChatMessage, DialogSummary } from "../src/entities/chat";

// jsdom не реализует нативные модальные окна: для теста достаточно атрибута.
beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function () {
        this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function () {
        this.removeAttribute("open");
    };
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

const user = {
    id: "user-1",
    email: "user@example.com",
    createdAt: "2026-11-23T00:00:00.000Z",
};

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
    description: null,
};

function message(
    id: string,
    text: string,
    attachments: ChatMessage["attachments"] = [],
): ChatMessage {
    return {
        id,
        role: "USER",
        text,
        createdAt: "2026-11-30T10:00:00.000Z",
        attachments,
    };
}

const first = message("m-1", "Первое сообщение");
const second = message("m-2", "Второе сообщение");

type Route = (init?: RequestInit) => Response | Promise<Response>;

/** Подменяет сеть по суффиксу пути; профиль шапки отвечает 404. */
function stubFetch(routes: Record<string, Route>) {
    const mock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        for (const [suffix, route] of Object.entries(routes))
            if (url.endsWith(suffix)) return Promise.resolve(route(init));
        if (url.endsWith("/auth/me")) return Promise.resolve(Response.json(user));
        if (url.endsWith("/me/profile"))
            return Promise.resolve(new Response(null, { status: 404 }));
        // История по умолчанию пустая: тест задаёт только нужные маршруты.
        if (url.endsWith("/messages") && init?.method !== "POST")
            return Promise.resolve(Response.json([]));
        return Promise.resolve(new Response(null, { status: 204 }));
    });
    vi.stubGlobal("fetch", mock);
    return mock;
}

function renderApp() {
    vi.stubEnv("VITE_API_URL", "http://localhost:3000");
    const store = createAppStore();
    render(
        <Provider store={store}>
            <MemoryRouter initialEntries={["/"]}>
                <App />
            </MemoryRouter>
        </Provider>,
    );
    return store;
}

const composer = () =>
    screen.getByLabelText("Сообщение") as HTMLTextAreaElement;
const fileInput = () =>
    screen.getByLabelText("Прикрепить файлы") as HTMLInputElement;
const sendButton = () => screen.getByRole("button", { name: "Отправить" });

function postBodies(
    mock: ReturnType<typeof stubFetch>,
    suffix: string,
): FormData[] {
    return mock.mock.calls
        .filter(
            ([url, init]) =>
                String(url).endsWith(suffix) && init?.method === "POST",
        )
        .map(([, init]) => init?.body as FormData);
}

it("создаёт диалог формой и отправляет первое сообщение", async () => {
    const mock = stubFetch({
        "/me/dialogs/dialog-1/messages": (init) =>
            init?.method === "POST"
                ? Response.json(message("m-1", "Нужны три сторис"), {
                      status: 201,
                  })
                : Response.json([]),
        "/me/dialogs": (init) =>
            init?.method === "POST"
                ? Response.json(dialog, { status: 201 })
                : Response.json([]),
    });
    renderApp();

    expect(
        await screen.findByText(/Выберите диалог слева или создайте первый/),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Создать диалог" }));
    const modal = screen.getByRole("dialog");
    fireEvent.change(within(modal).getByLabelText("Название"), {
        target: { value: "  Сторис про уход  " },
    });
    fireEvent.change(within(modal).getByLabelText("Описание"), {
        target: { value: "Мягкий тон" },
    });
    fireEvent.click(within(modal).getByRole("radio", { name: "Сторис" }));
    fireEvent.click(
        within(modal).getByRole("button", { name: "Создать диалог" }),
    );

    expect(
        await screen.findByRole("heading", { name: "Сторис про уход" }),
    ).toBeTruthy();
    expect(screen.getByText("Сторис · Мягкий тон")).toBeTruthy();

    const createPost = mock.mock.calls.find(
        ([url, init]) =>
            String(url).endsWith("/me/dialogs") && init?.method === "POST",
    )!;
    expect(JSON.parse(String(createPost[1]?.body))).toEqual({
        title: "Сторис про уход",
        description: "Мягкий тон",
        workType: "STORIES",
    });

    expect(await screen.findByText(/Опишите задачу своими словами/)).toBeTruthy();

    fireEvent.change(composer(), { target: { value: "  Нужны три сторис  " } });
    fireEvent.click(sendButton());

    expect(await screen.findByText("Нужны три сторис")).toBeTruthy();
    await waitFor(() => expect(composer().value).toBe(""));

    const forms = postBodies(mock, "/me/dialogs/dialog-1/messages");
    expect(forms).toHaveLength(1);
    expect(forms[0].get("text")).toBe("Нужны три сторис");
    expect(forms[0].get("clientId")).toMatch(/^[0-9a-f-]{36}$/);
});

it("открывает историю последнего диалога и переключает диалоги", async () => {
    stubFetch({
        "/me/dialogs/dialog-2/messages": () => Response.json([second]),
        "/me/dialogs/dialog-1/messages": () => Response.json([first]),
        "/me/dialogs": () => Response.json([dialog, secondDialog]),
    });
    renderApp();

    expect(await screen.findByText("Первое сообщение")).toBeTruthy();
    expect(screen.getByText("Сторис · Мягкий тон")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Рилс про уход/ }));

    expect(await screen.findByText("Второе сообщение")).toBeTruthy();
    expect(
        screen.getByRole("heading", { name: "Рилс про уход" }),
    ).toBeTruthy();
    // У второго диалога нет описания — подпись состоит из одного типа работы.
    expect(screen.getByText("Рилс")).toBeTruthy();
});

it("изменяет диалог из формы", async () => {
    const updated = { ...dialog, title: "Новое название" };
    const mock = stubFetch({
        "/me/dialogs/dialog-1/messages": () => Response.json([first]),
        "/me/dialogs/dialog-1": (init) =>
            init?.method === "PATCH"
                ? Response.json(updated)
                : new Response(null, { status: 204 }),
        "/me/dialogs": () => Response.json([dialog]),
    });
    renderApp();

    await screen.findByText("Первое сообщение");
    fireEvent.click(screen.getByRole("button", { name: "Изменить контекст диалога" }));

    const modal = screen.getByRole("dialog");
    const title = within(modal).getByLabelText("Название") as HTMLInputElement;
    expect(title.value).toBe("Сторис про уход");

    fireEvent.change(title, { target: { value: "Новое название" } });
    fireEvent.click(within(modal).getByRole("button", { name: "Сохранить" }));

    expect(
        await screen.findByRole("heading", { name: "Новое название" }),
    ).toBeTruthy();

    const patch = mock.mock.calls.find(
        ([url, init]) =>
            String(url).endsWith("/me/dialogs/dialog-1") &&
            init?.method === "PATCH",
    )!;
    expect(JSON.parse(String(patch[1]?.body))).toMatchObject({
        title: "Новое название",
    });
});

it("удаляет диалог после подтверждения и открывает следующий", async () => {
    let deleted = false;
    const mock = stubFetch({
        "/me/dialogs/dialog-1/messages": () => Response.json([first]),
        "/me/dialogs/dialog-2/messages": () => Response.json([second]),
        "/me/dialogs/dialog-1": (init) => {
            if (init?.method !== "DELETE")
                return new Response(null, { status: 204 });
            deleted = true;
            return new Response(null, { status: 204 });
        },
        "/me/dialogs": () =>
            Response.json(deleted ? [secondDialog] : [dialog, secondDialog]),
    });
    renderApp();

    await screen.findByText("Первое сообщение");
    fireEvent.click(screen.getByRole("button", { name: "Удалить диалог" }));

    const confirm = screen.getByRole("dialog");
    expect(within(confirm).getByText(/безвозвратно/)).toBeTruthy();
    fireEvent.click(
        within(confirm).getByRole("button", { name: "Удалить диалог" }),
    );

    expect(
        await screen.findByRole("heading", { name: "Рилс про уход" }),
    ).toBeTruthy();
    expect(await screen.findByText("Второе сообщение")).toBeTruthy();
    expect(
        mock.mock.calls.some(
            ([url, init]) =>
                String(url).endsWith("/me/dialogs/dialog-1") &&
                init?.method === "DELETE",
        ),
    ).toBe(true);
});

it("прикладывает фото и файл к сообщению", async () => {
    const photo = new File(["png"], "reference.png", { type: "image/png" });
    const document = new File(["pdf"], "brief.pdf", {
        type: "application/pdf",
    });
    const sent = message("m-1", "Референс", [
        {
            id: "a-1",
            kind: "PHOTO",
            fileName: "reference.png",
            mimeType: "image/png",
            size: 3,
            url: "/me/attachments/a-1",
        },
        {
            id: "a-2",
            kind: "FILE",
            fileName: "brief.pdf",
            mimeType: "application/pdf",
            size: 3,
            url: "/me/attachments/a-2",
        },
    ]);
    const mock = stubFetch({
        "/me/dialogs/dialog-1/messages": (init) =>
            init?.method === "POST"
                ? Response.json(sent, { status: 201 })
                : Response.json([]),
        "/me/dialogs": () => Response.json([dialog]),
    });
    renderApp();

    await screen.findByText(/Опишите задачу своими словами/);
    fireEvent.change(fileInput(), { target: { files: [photo, document] } });

    expect(screen.getByText("reference.png")).toBeTruthy();
    expect(screen.getByText("brief.pdf")).toBeTruthy();

    fireEvent.change(composer(), { target: { value: "Референс" } });
    fireEvent.click(sendButton());

    expect(await screen.findByText("Референс")).toBeTruthy();
    expect(await screen.findByAltText("reference.png")).toBeTruthy();
    expect(screen.getByRole("link", { name: /brief.pdf/ })).toBeTruthy();

    const form = postBodies(mock, "/me/dialogs/dialog-1/messages")[0];
    expect((form.get("photo") as File).name).toBe("reference.png");
    expect((form.getAll("files") as File[])[0].name).toBe("brief.pdf");
});

it("позволяет приложить несколько фото к одному сообщению", async () => {
    stubFetch({ "/me/dialogs": () => Response.json([dialog]) });
    renderApp();

    await screen.findByText(/Опишите задачу своими словами/);
    fireEvent.change(fileInput(), {
        target: {
            files: [
                new File(["1"], "one.png", { type: "image/png" }),
                new File(["2"], "two.png", { type: "image/png" }),
            ],
        },
    });

    expect(screen.getByText("one.png")).toBeTruthy();
    expect(screen.getByText("two.png")).toBeTruthy();
});

it("сохраняет текст и повторяет сбой сети с тем же clientId", async () => {
    let attempts = 0;
    const mock = stubFetch({
        "/me/dialogs/dialog-1/messages": (init) => {
            if (init?.method !== "POST")
                return Response.json([]);
            attempts += 1;
            return attempts === 1
                ? Promise.reject(new TypeError("network"))
                : Response.json(message("m-1", "Повторяемый текст"), {
                      status: 201,
                  });
        },
        "/me/dialogs": () => Response.json([dialog]),
    });
    renderApp();

    await screen.findByText(/Опишите задачу своими словами/);
    fireEvent.change(composer(), { target: { value: "Повторяемый текст" } });
    fireEvent.click(sendButton());

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Не удалось связаться с сервером");
    expect(composer().value).toBe("Повторяемый текст");

    fireEvent.click(screen.getByRole("button", { name: "Повторить" }));

    expect(await screen.findByText("Повторяемый текст")).toBeTruthy();
    await waitFor(() => expect(composer().value).toBe(""));

    const forms = postBodies(mock, "/me/dialogs/dialog-1/messages");
    expect(forms).toHaveLength(2);
    expect(forms[0].get("clientId")).toBe(forms[1].get("clientId"));
});

it("добавляет диктовку в черновик и ждёт отправки пользователем", async () => {
    const stopTrack = vi.fn();
    const getUserMedia = vi.fn().mockResolvedValue({
        getTracks: () => [{ stop: stopTrack }],
    });
    vi.stubGlobal("navigator", Object.create(navigator, {
        mediaDevices: { value: { getUserMedia } },
    }));
    vi.stubGlobal("MediaRecorder", class {
        static isTypeSupported = () => true;
        mimeType = "audio/webm;codecs=opus";
        state = "inactive";
        ondataavailable?: (event: { data: Blob }) => void;
        onstop?: () => void;

        start() {
            this.state = "recording";
        }

        stop() {
            this.state = "inactive";
            this.ondataavailable?.({ data: new Blob(["voice"]) });
            this.onstop?.();
        }
    });
    const mock = stubFetch({
        "/me/dialogs": () => Response.json([dialog]),
        "/me/dialogs/transcription": () => Response.json({ text: "добавим совет" }),
        "/dialog-1/messages": () => Response.json([]),
    });

    renderApp();
    fireEvent.click(await screen.findByRole("button", { name: "Диктовать" }));
    const stop = await screen.findByRole("button", { name: "Закончить запись" });
    fireEvent.change(composer(), { target: { value: "Пост про уход." } });
    fireEvent.click(stop);

    await waitFor(() => expect(composer().value).toBe("Пост про уход. добавим совет"));
    expect(stopTrack).toHaveBeenCalled();
    const [form] = postBodies(mock, "/me/dialogs/transcription");
    expect(form.get("file")).toMatchObject({ type: "audio/webm", size: 5 });
    expect(postBodies(mock, "/dialog-1/messages")).toHaveLength(0);
});
