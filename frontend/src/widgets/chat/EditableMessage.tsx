import { useRef, useState } from "react";
import { updateMessage } from "../../entities/chat/api/chat-api";
import type { ChatMessage } from "../../entities/chat";
import { replaceMessage } from "../../entities/chat/model/chat-slice";
import { useAppDispatch } from "../../shared/store";
import { Button } from "../../shared/ui";
import { ChatIconButton } from "./ChatIconButton";

export function EditableMessage({
    dialogId,
    message,
}: {
    dialogId: string;
    message: ChatMessage;
}) {
    const dispatch = useAppDispatch();
    const [text, setText] = useState<string | null>(null);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const editButton = useRef<HTMLDivElement>(null);

    function close() {
        setText(null);
        setError("");
        requestAnimationFrame(() =>
            editButton.current?.querySelector("button")?.focus(),
        );
    }

    async function save() {
        if (pending || !text?.trim()) return;
        setPending(true);
        setError("");
        try {
            const updated = await updateMessage(
                dialogId,
                message.id,
                text.trim(),
            );
            dispatch(replaceMessage({ dialogId, message: updated }));
            close();
        } catch (reason) {
            setError(
                reason instanceof Error
                    ? reason.message
                    : "Не удалось изменить сообщение.",
            );
        } finally {
            setPending(false);
        }
    }

    if (text !== null) {
        return (
            <form
                className="flex w-full max-w-prose flex-col gap-2 rounded-panel border border-line p-3"
                onSubmit={(event) => {
                    event.preventDefault();
                    void save();
                }}
            >
                <label className="flex flex-col gap-2 text-caption">
                    Текст сообщения
                    <textarea
                        autoFocus
                        value={text}
                        readOnly={pending}
                        maxLength={2000}
                        required
                        className="min-h-24 rounded-control border border-line p-2 text-base"
                        onChange={(event) => setText(event.currentTarget.value)}
                    />
                </label>
                {error && (
                    <p role="alert" className="text-caption">
                        {error}
                    </p>
                )}
                <div className="flex flex-wrap justify-end gap-2">
                    <button
                        type="button"
                        className="min-h-11 px-3 text-caption"
                        disabled={pending}
                        onClick={close}
                    >
                        Отмена
                    </button>
                    <Button type="submit" disabled={pending || !text.trim()}>
                        {pending ? "Сохраняем…" : "Сохранить"}
                    </Button>
                </div>
            </form>
        );
    }

    return (
        <div ref={editButton} className="flex max-w-full items-start gap-2">
            {message.text && (
                <p className="min-w-0 max-w-prose whitespace-pre-wrap break-words rounded-panel bg-accent/10 px-4 py-3">
                    {message.text}
                </p>
            )}
            <ChatIconButton
                icon="edit"
                label="Изменить сообщение"
                onClick={() => setText(message.text)}
            />
        </div>
    );
}
