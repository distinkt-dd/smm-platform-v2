import { useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import type { ChatRequestError } from "../../entities/chat";
import { createClientId } from "../../entities/chat";
import { Button, Textarea } from "../../shared/ui";

type ChatComposerProps = {
    pending: boolean;
    error: ChatRequestError | null;
    /** Возвращает `true`, если сервер принял сообщение. */
    onSend: (text: string, clientId: string) => Promise<boolean>;
};

/**
 * Поле ввода и отправка. Текст остаётся локальным состоянием: при ошибке он
 * не пропадает, а повтор уходит с тем же `clientId`, поэтому сервер не
 * создаёт дубль.
 */
export const ChatComposer = ({ pending, error, onSend }: ChatComposerProps) => {
    const [draft, setDraft] = useState("");
    /** UUID текущей попытки: новый создаётся только для другого текста. */
    const attempt = useRef<{ text: string; clientId: string } | null>(null);
    const canSend = draft.trim().length > 0 && !pending;

    const submit = async () => {
        const text = draft.trim();
        if (!text || pending) return;

        const clientId =
            attempt.current?.text === text
                ? attempt.current.clientId
                : createClientId();
        attempt.current = { text, clientId };

        const sent = await onSend(text, clientId);
        if (!sent) return;

        attempt.current = null;
        // Пока ждали ответ, текст могли дописать: очищаем только отправленное.
        setDraft((current) => (current.trim() === text ? "" : current));
    };

    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void submit();
    };

    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        // Enter отправляет, Shift+Enter переносит строку. Во время ввода
        // иероглифов Enter принадлежит редактору состава.
        if (
            event.key !== "Enter" ||
            event.shiftKey ||
            event.nativeEvent.isComposing
        )
            return;
        event.preventDefault();
        void submit();
    };

    // Ошибку валидации и `400` показывает само поле: там её ждут рядом с текстом.
    const fieldError =
        error?.kind === "validation"
            ? (error.fields.text ?? error.fields[""])
            : error?.kind === "http" && error.status === 400
              ? error.message
              : undefined;
    const panelError = error !== null && fieldError === undefined ? error : null;
    const retryable =
        panelError !== null &&
        (panelError.kind === "network" ||
            (panelError.kind === "http" && panelError.status >= 500));

    return (
        <form className="flex flex-col gap-3" onSubmit={onSubmit} noValidate>
            <Textarea
                label="Сообщение"
                rows={3}
                value={draft}
                maxLength={2000}
                error={fieldError}
                placeholder="Напишите сообщение…"
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={onKeyDown}
            />
            {panelError && (
                <div
                    role="alert"
                    className="flex flex-col gap-3 rounded-control border border-line px-4 py-3"
                >
                    <p>{panelError.message}</p>
                    {retryable && (
                        <Button
                            className="self-start"
                            disabled={!canSend}
                            onClick={() => void submit()}
                        >
                            Повторить
                        </Button>
                    )}
                </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-label text-ink-muted">
                    Enter — отправить, Shift+Enter — новая строка.
                </p>
                <Button type="submit" disabled={!canSend}>
                    {pending ? "Отправляем…" : "Отправить"}
                </Button>
            </div>
        </form>
    );
};
