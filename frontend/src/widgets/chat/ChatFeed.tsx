import type { ChatMessage } from "../../entities/chat";
import { Button } from "../../shared/ui";

const timeFormatter = new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
});

/** Нечитаемая дата не должна ломать ленту: время просто не показываем. */
function formatTime(value: string): string {
    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? "" : timeFormatter.format(date);
}

type ChatFeedProps = {
    messages: ChatMessage[];
    /** Последний диалог не найден: предлагаем начать новый. */
    missing: boolean;
    onStartNew: () => void;
};

/**
 * Лента сообщений и пустое состояние. Новые сообщения объявляются
 * программам чтения с экрана через `aria-live`; порядок — как у сервера,
 * от старых к новым.
 */
export const ChatFeed = ({ messages, missing, onStartNew }: ChatFeedProps) => {
    if (messages.length === 0)
        return (
            <div className="flex flex-1 flex-col justify-center gap-4">
                <p className="text-ink-muted">
                    {missing
                        ? "Диалог не найден. Начните новый — введённый текст останется в поле."
                        : "Здесь появится история. Опишите задачу своими словами — первое сообщение создаст диалог."}
                </p>
                {missing && (
                    <Button className="self-start" onClick={onStartNew}>
                        Начать новый диалог
                    </Button>
                )}
            </div>
        );

    return (
        <ol
            aria-label="История сообщений"
            aria-live="polite"
            className="flex flex-1 flex-col gap-5"
        >
            {messages.map((message) => (
                <li
                    key={message.id}
                    className={`flex min-w-0 flex-col gap-1 ${
                        message.role === "USER" ? "items-end" : "items-start"
                    }`}
                >
                    {message.role === "ASSISTANT" && (
                        <span className="text-label font-semibold">
                            Ассистент
                        </span>
                    )}
                    <p className="max-w-prose whitespace-pre-wrap break-words rounded-panel bg-surface-muted px-4 py-3">
                        {message.text}
                    </p>
                    <time
                        dateTime={message.createdAt}
                        className="text-label text-ink-muted"
                    >
                        {formatTime(message.createdAt)}
                    </time>
                </li>
            ))}
        </ol>
    );
};
