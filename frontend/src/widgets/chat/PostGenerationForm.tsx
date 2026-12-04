import { useEffect, useRef, useState } from "react";
import {
    addGeneratedMessage,
    attachmentUrl,
    createClientId,
    listMessages,
    requestPostGeneration,
    type ChatMessage,
    type GenerationRequest,
} from "../../entities/chat";
import { ApiHttpError } from "../../shared/api/api";
import { useAppDispatch } from "../../shared/store";
import { Button } from "../../shared/ui";

type Props = {
    dialogId: string;
    messages: ChatMessage[];
    disabled: boolean;
};

export function PostGenerationForm({ dialogId, messages, disabled }: Props) {
    const dispatch = useAppDispatch();
    const [excluded, setExcluded] = useState<string[]>([]);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const attempt = useRef<GenerationRequest | null>(null);
    const inFlight = useRef<AbortController | null>(null);

    useEffect(() => () => inFlight.current?.abort(), []);

    const photos = messages.flatMap(({ attachments }) =>
        attachments.filter(({ kind }) => kind === "PHOTO"),
    );
    const selectedPhotos = photos.filter(({ id }) => !excluded.includes(id));
    const selected = selectedPhotos.map(({ id }) => id);
    const photosTooLarge = selectedPhotos.reduce((total, { size }) => total + size, 0) > 11 * 1024 * 1024;
    const hasBrief = messages.some(
        ({ role, text }) => role === "USER" && text.trim(),
    );

    async function generate() {
        if (inFlight.current) return;
        const controller = new AbortController();
        const { signal } = controller;
        inFlight.current = controller;
        const body = attempt.current ?? {
            clientId: createClientId(),
            photoIds: selected,
        };
        attempt.current = body;
        setPending(true);
        setError("");
        let completed = false;
        try {
            const pollingDeadline = AbortSignal.timeout(95_000);
            let response = await requestPostGeneration(dialogId, body, signal);
            while (response.status === "pending") {
                if (pollingDeadline.aborted)
                    throw new Error(
                        "Проверка заняла слишком много времени. Повторите запрос.",
                    );
                await new Promise((resolve) => setTimeout(resolve, 1250));
                if (signal.aborted) return;
                response = await requestPostGeneration(dialogId, body, signal);
            }
            completed = true;
            const history = await listMessages(dialogId);
            if (signal.aborted) return;
            const message = history.find(({ id }) => id === response.messageId);
            if (!message)
                throw new Error(
                    "Не удалось получить ответ из истории. Повторите запрос.",
                );
            dispatch(addGeneratedMessage({ dialogId, message }));
            attempt.current = null;
        } catch (reason) {
            if (signal.aborted) return;
            if (
                !completed &&
                reason instanceof ApiHttpError &&
                reason.messages.length > 0
            ) {
                attempt.current = null;
            }
            setError(
                reason instanceof Error
                    ? reason.message
                    : "Не удалось подготовить пост.",
            );
        } finally {
            inFlight.current = null;
            if (!signal.aborted) setPending(false);
        }
    }

    return (
        <section
            aria-label="Подготовка поста"
            className="flex flex-col gap-3 rounded-panel border border-line bg-surface-muted p-4"
        >
            {photos.length > 0 && (
                <fieldset disabled={disabled || pending} className="min-w-0">
                    <legend className="mb-2 text-caption font-semibold">
                        Фото для поста
                    </legend>
                    <div className="flex flex-wrap gap-2">
                        {photos.map((photo) => (
                            <label
                                key={photo.id}
                                className="flex max-w-full items-center gap-2 rounded-control border border-line p-2 text-caption"
                            >
                                <input
                                    type="checkbox"
                                    checked={selected.includes(photo.id)}
                                    onChange={(event) => {
                                        const checked =
                                            event.currentTarget.checked;
                                        attempt.current = null;
                                        setExcluded((previous) =>
                                            checked
                                                ? previous.filter((id) => id !== photo.id)
                                                : [...previous, photo.id],
                                        );
                                    }}
                                />
                                <img
                                    src={attachmentUrl(photo.url)}
                                    alt=""
                                    className="size-10 rounded-control object-cover"
                                />
                                <span className="min-w-0 break-all">
                                    {photo.fileName}
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>
            )}
            <p className="text-caption text-ink-muted">
                Фото для Polza AI: {selected.length} из {photos.length}. Также отправятся бриф, история диалога и данные профиля.
            </p>
            {photosTooLarge && <p role="alert">Для генерации выберите фото общим размером до 11 МБ.</p>}
            {error && (
                <p role="alert" className="text-caption">
                    {error}
                </p>
            )}
            {pending && (
                <p role="status" className="text-caption">
                    Готовим ответ…
                </p>
            )}
            <Button
                className="self-start"
                disabled={
                    disabled || pending || photosTooLarge || (!hasBrief && selected.length === 0)
                }
                onClick={() => void generate()}
            >
                {error ? "Повторить генерацию" : "Подготовить пост"}
            </Button>
        </section>
    );
}
