import { attachmentUrl, type ChatMessage } from "../../entities/chat";
import { EditableMessage } from "./EditableMessage";
import { formatSize } from "./labels";
import { GeneratedDraft } from "./GeneratedDraft";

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
    dialogId: string;
    messages: ChatMessage[];
};

/**
 * Лента сообщений и пустое состояние диалога. Новые сообщения объявляются
 * программам чтения с экрана через `aria-live`; порядок — как у сервера,
 * от старых к новым. Фото показываются превью, файлы — ссылкой на скачивание.
 */
export const ChatFeed = ({ dialogId, messages }: ChatFeedProps) => {
    if (messages.length === 0)
        return (
            <div className="flex flex-1 flex-col justify-center gap-3">
                <p className="text-ink-muted">
                    Опишите задачу своими словами и приложите материалы — фото
                    или файлы. Первое сообщение начнёт историю.
                </p>
            </div>
        );

    const drafts = messages
        .filter((message) => message.postGeneration?.kind === "draft")
        .reverse();

    return (
        <>
            {drafts.length > 0 && (
                <details className="rounded-panel border border-line bg-surface-muted px-4 py-3">
                    <summary className="cursor-pointer font-semibold">
                        История черновиков ({drafts.length})
                    </summary>
                    <ul className="mt-2 divide-y divide-line">
                        {drafts.map(({ id, text, createdAt }) => (
                            <li key={id}>
                                <a
                                    href={`#draft-${id}`}
                                    className="flex items-center justify-between gap-3 py-2 text-caption text-link"
                                    onClick={(event) => {
                                        const target = document.getElementById(
                                            `draft-${id}`,
                                        );
                                        if (!target) return;
                                        event.preventDefault();
                                        target.focus({ preventScroll: true });
                                        target.scrollIntoView({
                                            block: "start",
                                        });
                                    }}
                                >
                                    <span className="min-w-0 truncate">
                                        {text}
                                    </span>
                                    <time
                                        dateTime={createdAt}
                                        className="shrink-0 text-ink-muted"
                                    >
                                        {formatTime(createdAt)}
                                    </time>
                                </a>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
            <ol
                aria-label="История сообщений"
                aria-live="polite"
                className="flex flex-1 flex-col gap-5"
            >
                {messages.map((message) => (
                    <li
                        key={message.id}
                        id={
                            message.postGeneration?.kind === "draft"
                                ? `draft-${message.id}`
                                : undefined
                        }
                        tabIndex={
                            message.postGeneration?.kind === "draft"
                                ? -1
                                : undefined
                        }
                        className={`motion-enter flex min-w-0 flex-col gap-2 ${
                            message.role === "USER"
                                ? "items-end"
                                : "items-start"
                        }`}
                    >
                        {message.role === "ASSISTANT" && (
                            <span className="text-label font-semibold">
                                {message.postGeneration?.kind ===
                                "clarification"
                                    ? "Уточнение"
                                    : message.postGeneration?.kind === "draft"
                                      ? "Черновик поста"
                                      : "Ассистент"}
                            </span>
                        )}
                        {message.role === "USER" ? (
                            <EditableMessage
                                dialogId={dialogId}
                                message={message}
                            />
                        ) : (
                            message.text !== "" && (
                                <p className="max-w-prose whitespace-pre-wrap break-words rounded-panel bg-surface-muted px-4 py-3">
                                    {message.text}
                                </p>
                            )
                        )}
                        {message.postGeneration?.kind === "draft" && (
                            <GeneratedDraft
                                dialogId={dialogId}
                                messageId={message.id}
                                initialText={message.text}
                                photos={message.postGeneration.photos}
                                photoIds={message.postGeneration.photoIds}
                                attachments={messages.flatMap(
                                    (item) => item.attachments,
                                )}
                            />
                        )}
                        {message.attachments.length > 0 && (
                            <ul
                                aria-label="Вложения сообщения"
                                className="flex max-w-prose flex-col items-end gap-2"
                            >
                                {message.attachments.map((attachment) =>
                                    attachment.kind === "PHOTO" ? (
                                        <li key={attachment.id}>
                                            <a
                                                href={attachmentUrl(
                                                    attachment.url,
                                                )}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex"
                                            >
                                                <img
                                                    src={attachmentUrl(
                                                        attachment.url,
                                                    )}
                                                    alt={attachment.fileName}
                                                    loading="lazy"
                                                    className="max-h-64 w-auto max-w-full rounded-panel border border-line"
                                                />
                                            </a>
                                        </li>
                                    ) : (
                                        <li key={attachment.id}>
                                            <a
                                                href={attachmentUrl(
                                                    attachment.url,
                                                )}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-2 text-caption text-link underline underline-offset-4"
                                            >
                                                {attachment.fileName} ·{" "}
                                                {formatSize(attachment.size)}
                                            </a>
                                        </li>
                                    ),
                                )}
                            </ul>
                        )}
                        <time
                            dateTime={message.createdAt}
                            className="text-label text-ink-muted"
                        >
                            {formatTime(message.createdAt)}
                        </time>
                    </li>
                ))}
            </ol>
        </>
    );
};
