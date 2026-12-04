import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
    cancelScheduledTelegram, listScheduledTelegram, type ScheduledPublication,
} from "../../entities/telegram-connection/api";
import { Button, LoadingSkeleton } from "../../shared/ui";

const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const monthLabel = new Intl.DateTimeFormat("ru", { month: "long", year: "numeric" });
const dayLabel = new Intl.DateTimeFormat("ru", { day: "numeric", month: "long" });
const timeLabel = new Intl.DateTimeFormat("ru", { hour: "2-digit", minute: "2-digit" });
const statusLabels: Record<ScheduledPublication["status"], string> = {
    SCHEDULED: "Запланировано",
    SENDING: "Отправляется",
    PUBLISHED: "Опубликовано",
    REJECTED: "Не отправлено",
    UNKNOWN: "Проверьте отправку в Telegram",
    CANCELLED: "Отменено",
};

function initialDay(value: string | null) {
    const date = value ? new Date(value) : new Date();
    return Number.isNaN(date.getTime()) ? new Date() : date;
}

export function CalendarPage() {
    const [query] = useSearchParams();
    const [today, setToday] = useState(() => new Date().toDateString());
    const [selected, setSelected] = useState(() => initialDay(query.get("date")));
    const year = selected.getFullYear();
    const month = selected.getMonth();
    const day = selected.getDate();
    const [data, setData] = useState<{ key: string; posts: ScheduledPublication[] }>();
    const [error, setError] = useState("");
    const [cancelError, setCancelError] = useState("");
    const [cancelling, setCancelling] = useState("");
    const [version, setVersion] = useState(0);
    const key = `${year}-${month}`;

    useEffect(() => {
        let active = true;
        let loading = false;
        async function refresh() {
            if (loading) return;
            loading = true;
            try {
                const posts = await listScheduledTelegram(new Date(year, month, 1), new Date(year, month + 1, 1));
                if (!active) return;
                setData({ key, posts });
                setToday(new Date().toDateString());
                setError("");
            } catch {
                if (active) setError("Не удалось обновить календарь.");
            } finally {
                loading = false;
            }
        }
        void refresh();
        const timer = window.setInterval(() => void refresh(), 10_000);
        return () => {
            active = false;
            window.clearInterval(timer);
        };
    }, [key, year, month, version]);

    async function cancel(id: string) {
        setCancelling(id);
        setCancelError("");
        try {
            await cancelScheduledTelegram(id);
            setData((current) => current && {
                ...current,
                posts: current.posts.map((post) => post.id === id ? { ...post, status: "CANCELLED" } : post),
            });
        } catch (reason) {
            setCancelError(reason instanceof Error ? reason.message : "Не удалось отменить публикацию.");
        } finally {
            setCancelling("");
            setVersion((previous) => previous + 1);
        }
    }

    function changeMonth(offset: number) {
        setSelected(new Date(year, month + offset, 1));
        setError("");
        setCancelError("");
    }

    const posts = data?.key === key ? data.posts : undefined;
    const postsByDay = new Map<number, ScheduledPublication[]>();
    for (const post of posts ?? []) {
        const date = new Date(post.scheduledAt).getDate();
        const existing = postsByDay.get(date) ?? [];
        existing.push(post);
        postsByDay.set(date, existing);
    }
    const selectedPosts = postsByDay.get(day) ?? [];
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const days = new Date(year, month + 1, 0).getDate();


    return (
        <div className="mx-auto w-full max-w-3xl space-y-6">
            <h1 className="text-2xl font-semibold">Календарь публикаций</h1>
            <section aria-label="Календарь на месяц" className="rounded-panel border border-line bg-surface p-2 sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                    <button type="button" className="size-11 shrink-0 rounded-control text-xl hover:bg-surface-muted" aria-label="Предыдущий месяц" onClick={() => changeMonth(-1)}>‹</button>
                    <h2 className="text-center text-base font-semibold first-letter:uppercase sm:text-xl" aria-live="polite">{monthLabel.format(selected)}</h2>
                    <button type="button" className="size-11 shrink-0 rounded-control text-xl hover:bg-surface-muted" aria-label="Следующий месяц" onClick={() => changeMonth(1)}>›</button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center">
                    {weekdays.map((name) => <span className="py-2 text-caption text-ink-muted" key={name}>{name}</span>)}
                    {Array.from({ length: firstWeekday }, (_, index) => <span key={`blank-${index}`} />)}
                    {Array.from({ length: days }, (_, index) => {
                        const number = index + 1;
                        const date = new Date(year, month, number);
                        const isToday = date.toDateString() === today;
                        const count = postsByDay.get(number)?.length ?? 0;
                        return (
                            <button key={number} type="button" aria-pressed={day === number}
                                aria-current={isToday ? "date" : undefined}
                                aria-label={`${dayLabel.format(date)}, публикаций: ${count}`}
                                className={`flex min-h-11 min-w-0 flex-col items-center justify-center rounded-control text-sm sm:min-h-14 ${day === number ? "bg-ink text-surface" : "hover:bg-surface-muted"} ${isToday ? "font-bold underline" : ""}`}
                                onClick={() => {
                                    setSelected(date);
                                    setCancelError("");
                                }}>
                                {number}
                                {count > 0 && <span aria-hidden="true" className="h-1 w-3 rounded-full bg-current" />}
                            </button>
                        );
                    })}
                </div>
            </section>
            <section aria-labelledby="publication-day" className="space-y-3">
                <h2 id="publication-day" className="text-lg font-semibold">{dayLabel.format(selected)}</h2>
                {error && <div role="alert" className="flex flex-wrap items-center gap-2">
                    <p>{error}</p>
                    <Button onClick={() => setVersion((previous) => previous + 1)}>Обновить</Button>
                </div>}
                {cancelError && <p role="alert">{cancelError}</p>}
                {!posts && !error && <LoadingSkeleton label="Загружаем публикации…" blocks={["h-16 w-full"]} />}
                {posts && selectedPosts.length === 0 && (
                    <p className="text-ink-muted">На этот день публикаций нет. <Link className="underline" to="/">Запланировать пост из диалога</Link></p>
                )}
                <ul className="space-y-2">
                    {selectedPosts.map((post) => (
                        <li key={post.id} className="space-y-2 rounded-panel border border-line bg-surface p-4">
                            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                <time className="font-semibold tabular-nums" dateTime={post.scheduledAt}>{timeLabel.format(new Date(post.scheduledAt))}</time>
                                <span className="min-w-0 break-words">Telegram · {post.destination}</span>
                                <span className="text-caption text-ink-muted">{statusLabels[post.status]}</span>
                            </div>
                            <p className="whitespace-pre-wrap break-words">{post.text}</p>
                            {post.status === "SCHEDULED" && (
                                <Button disabled={Boolean(cancelling)} onClick={() => void cancel(post.id)}>
                                    {cancelling === post.id ? "Отменяем…" : "Отменить публикацию"}
                                </Button>
                            )}
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}
