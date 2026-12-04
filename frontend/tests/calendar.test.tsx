// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { getTelegram, listScheduledTelegram, cancelScheduledTelegram, scheduleTelegram } from "../src/entities/telegram-connection/api";
import { PublishDraft } from "../src/widgets/chat/PublishDraft";
import { CalendarPage } from "../src/pages/calendar/CalendarPage";

vi.mock("../src/entities/telegram-connection/api", () => ({
    getTelegram: vi.fn(),
    scheduleTelegram: vi.fn(),
    publishTelegram: vi.fn(),
    listScheduledTelegram: vi.fn(),
    cancelScheduledTelegram: vi.fn(),
}));

vi.mock("../src/entities/vk-connection/api", () => ({
    getVkConnection: vi.fn().mockResolvedValue(null),
}));

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

it("uses the local month, shows the selected day's posts and cancels a scheduled post", async () => {
    const scheduledAt = new Date(2026, 11, 5, 10, 30).toISOString();
    const post = { id: "post", scheduledAt, text: "Текст публикации", destination: "Тестовый канал", status: "SCHEDULED" } as const;
    vi.mocked(listScheduledTelegram).mockResolvedValueOnce([post]).mockResolvedValue([{ ...post, status: "CANCELLED" }]);
    vi.mocked(cancelScheduledTelegram).mockResolvedValue({ status: "CANCELLED" });
    render(
        <MemoryRouter initialEntries={[`/calendar?date=${encodeURIComponent(scheduledAt)}`]}>
            <CalendarPage />
        </MemoryRouter>,
    );

    expect(await screen.findByText("Текст публикации")).toBeTruthy();
    expect(listScheduledTelegram).toHaveBeenCalledWith(new Date(2026, 11, 1), new Date(2027, 0, 1));
    expect(screen.getByText("10:30")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "6 декабря, публикаций: 0" }));
    expect(screen.queryByText("Текст публикации")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "5 декабря, публикаций: 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Отменить публикацию" }));
    expect(await screen.findByText("Отменено")).toBeTruthy();
    expect(cancelScheduledTelegram).toHaveBeenCalledWith("post");
});

it("schedules the draft in the browser's timezone and links to the selected date", async () => {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
    vi.mocked(getTelegram).mockResolvedValue({
        configured: true,
        connection: { chatId: "-123", title: "Тестовый канал", kind: "channel" },
        pending: null,
    });
    const dateTime = "2099-12-05T10:30";
    const scheduledAt = new Date(dateTime).toISOString();
    vi.mocked(scheduleTelegram).mockResolvedValue({
        id: "post", scheduledAt, text: "Черновик", destination: "Тестовый канал", status: "SCHEDULED",
    });
    render(
        <MemoryRouter>
            <PublishDraft dialogId="dialog" initialText="Черновик" photos={[]} onClose={vi.fn()} />
        </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("checkbox", { name: "Запланировать публикацию" }));
    fireEvent.change(screen.getByLabelText(/Дата и время/), { target: { value: dateTime } });
    fireEvent.click(screen.getByRole("button", { name: "Добавить в расписание" }));

    expect(await screen.findByRole("link", { name: "Открыть календарь" })).toHaveProperty(
        "search", `?date=${encodeURIComponent(scheduledAt)}`,
    );
    expect(scheduleTelegram).toHaveBeenCalledWith({
        id: expect.any(String), chatId: "-123", text: "Черновик", dialogId: "dialog", photoIds: [], scheduledAt,
    });
});
