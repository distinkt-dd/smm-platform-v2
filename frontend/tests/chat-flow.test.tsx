// @vitest-environment jsdom
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import App from "../src/App";
import { createAppStore } from "../src/app/store";
import type { ChatMessage, DialogSummary } from "../src/entities/chat";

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
    title: "Первое сообщение",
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

type Route = (init?: RequestInit) => Response | Promise<Response>;

/**
 * Подменяет сеть по суффиксу пути. Сессия восстанавливается пользователем,
 * профиль шапки отвечает `404`; всё остальное — пустой успешный ответ.
 */
function stubFetch(routes: Record<string, Route>) {
    const mock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        for (const [suffix, route] of Object.entries(routes))
            if (url.endsWith(suffix)) return Promise.resolve(route(init));
        if (url.endsWith("/auth/me")) return Promise.resolve(Response.json(user));
        if (url.endsWith("/me/profile"))
            return Promise.resolve(new Response(null, { status: 404 }));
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

const sendButton = () => screen.getByRole("button", { name: "Отправить" });

function postBodies(
    mock: ReturnType<typeof stubFetch>,
    suffix: string,
): Array<{ text: string; clientId: string }> {
    return mock.mock.calls
        .filter(
            ([url, init]) =>
                String(url).endsWith(suffix) && init?.method === "POST",
        )
        .map(([, init]) => JSON.parse(String(init?.body)));
}

it("показывает пустое состояние и начинает диалог с первого сообщения", async () => {
    const created = message("m-1", "Нужны три сторис");
    const mock = stubFetch({
        "/me/dialogs": (init) =>
            init?.method === "POST"
                ? Response.json({ dialog, message: created }, { status: 201 })
                : Response.json([]),
    });
    renderApp();

    expect(await screen.findByText(/Здесь появится история/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Диалог" })).toBeTruthy();

    fireEvent.change(composer(), { target: { value: "  Нужны три сторис  " } });
    fireEvent.click(sendButton());

    expect(await screen.findByText("Нужны три сторис")).toBeTruthy();
    await waitFor(() => expect(composer().value).toBe(""));

    const bodies = postBodies(mock, "/me/dialogs");
    expect(bodies).toHaveLength(1);
    expect(bodies[0].text).toBe("Нужны три сторис");
    expect(bodies[0].clientId).toMatch(/^[0-9a-f-]{36}$/);
});

it("восстанавливает историю последнего диалога и продолжает его", async () => {
    const first = message("m-1", "Первое сообщение");
    const second = message("m-2", "Второе сообщение");
    const mock = stubFetch({
        "/me/dialogs/dialog-1/messages": (init) =>
            init?.method === "POST"
                ? Response.json(second, { status: 201 })
                : Response.json([first]),
        "/me/dialogs": () => Response.json([dialog]),
    });
    renderApp();

    expect(await screen.findByText("Первое сообщение")).toBeTruthy();

    fireEvent.change(composer(), { target: { value: "Второе сообщение" } });
    fireEvent.click(sendButton());

    expect(await screen.findByText("Второе сообщение")).toBeTruthy();
    expect(postBodies(mock, "/me/dialogs/dialog-1/messages")).toHaveLength(1);
});

it("сохраняет текст и повторяет сбой сети с тем же clientId", async () => {
    let attempts = 0;
    const created = message("m-1", "Повторяемый текст");
    const mock = stubFetch({
        "/me/dialogs": (init) => {
            if (init?.method !== "POST") return Response.json([]);
            attempts += 1;
            return attempts === 1
                ? Promise.reject(new TypeError("network"))
                : Response.json({ dialog, message: created }, { status: 201 });
        },
    });
    renderApp();

    await screen.findByText(/Здесь появится история/);
    fireEvent.change(composer(), {
        target: { value: "Повторяемый текст" },
    });
    fireEvent.click(sendButton());

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Не удалось связаться с сервером");
    expect(composer().value).toBe("Повторяемый текст");

    fireEvent.click(screen.getByRole("button", { name: "Повторить" }));

    expect(await screen.findByText("Повторяемый текст")).toBeTruthy();
    await waitFor(() => expect(composer().value).toBe(""));

    const bodies = postBodies(mock, "/me/dialogs");
    expect(bodies).toHaveLength(2);
    expect(bodies[0].text).toBe("Повторяемый текст");
    expect(bodies[0].clientId).toBe(bodies[1].clientId);
});

it("на потерянном диалоге сохраняет текст и начинает новый", async () => {
    let created = false;
    const mock = stubFetch({
        "/me/dialogs/dialog-1/messages": (init) =>
            init?.method === "POST"
                ? Response.json(
                      { message: "Диалог не найден!" },
                      { status: 404 },
                  )
                : Response.json([]),
        "/me/dialogs": (init) => {
            if (init?.method !== "POST") return Response.json([dialog]);
            created = true;
            return Response.json(
                {
                    dialog,
                    message: message("m-1", "Текст после потери диалога"),
                },
                { status: 201 },
            );
        },
    });
    renderApp();

    await screen.findByText(/Здесь появится история/);
    fireEvent.change(composer(), {
        target: { value: "Текст после потери диалога" },
    });
    fireEvent.click(sendButton());

    expect(await screen.findByText(/Диалог не найден/)).toBeTruthy();
    expect(composer().value).toBe("Текст после потери диалога");

    fireEvent.click(screen.getByRole("button", { name: "Начать новый диалог" }));
    expect(screen.queryByText(/Диалог не найден/)).toBeNull();

    fireEvent.click(sendButton());

    expect(await screen.findByText("Текст после потери диалога")).toBeTruthy();
    expect(created).toBe(true);
    expect(postBodies(mock, "/me/dialogs")).toHaveLength(1);
});

it("показывает ошибку загрузки истории и повторяет запрос", async () => {
    let failed = false;
    stubFetch({
        "/me/dialogs": () => {
            if (failed) return Response.json([]);
            failed = true;
            return Promise.reject(new TypeError("network"));
        },
    });
    renderApp();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Не удалось связаться с сервером");

    fireEvent.click(screen.getByRole("button", { name: "Повторить" }));

    expect(await screen.findByText(/Здесь появится история/)).toBeTruthy();
});
