import { useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import {
    ATTACHMENT_LIMITS,
    chatMessages,
    createClientId,
    isPhotoFile,
    type ChatRequestError,
} from "../../entities/chat";
import { Button, Textarea } from "../../shared/ui";
import { formatSize } from "./labels";

export type SendMessagePayload = {
    text: string;
    clientId: string;
    photo?: File;
    files: File[];
};

type ChatComposerProps = {
    pending: boolean;
    error: ChatRequestError | null;
    /** Сколько фото-референсов и файлов ещё можно приложить к диалогу. */
    photosLeft: number;
    filesLeft: number;
    /** Возвращает `true`, если сервер принял сообщение. */
    onSend: (payload: SendMessagePayload) => Promise<boolean>;
};

/**
 * Поле ввода, вложения и отправка. Текст и выбранные файлы остаются локальным
 * состоянием: при ошибке они не пропадают, а повтор уходит с тем же
 * `clientId`, поэтому сервер не создаёт дубль.
 *
 * Лимиты проверяются до отправки, чтобы не гонять мегабайты зря; сервер
 * проверяет их повторно и остаётся источником истины.
 */
export const ChatComposer = ({
    pending,
    error,
    photosLeft,
    filesLeft,
    onSend,
}: ChatComposerProps) => {
    const [draft, setDraft] = useState("");
    const [photo, setPhoto] = useState<File | undefined>();
    const [files, setFiles] = useState<File[]>([]);
    const [attachmentError, setAttachmentError] = useState<string | null>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    /** UUID текущей попытки: новый создаётся только для другого сообщения. */
    const attempt = useRef<{ signature: string; clientId: string } | null>(null);

    const signature = [
        draft.trim(),
        photo ? `${photo.name}:${photo.size}` : "",
        ...files.map((file) => `${file.name}:${file.size}`),
    ].join("|");
    const hasAttachment = Boolean(photo) || files.length > 0;
    const canSend = (draft.trim().length > 0 || hasAttachment) && !pending;

    const submit = async () => {
        const text = draft.trim();
        if (!text && !photo && files.length === 0) {
            setAttachmentError(chatMessages.textOrAttachment);
            return;
        }
        if (pending) return;

        const clientId =
            attempt.current?.signature === signature
                ? attempt.current.clientId
                : createClientId();
        attempt.current = { signature, clientId };

        const sent = await onSend({ text, clientId, photo, files });
        if (!sent) return;

        attempt.current = null;
        // Пока ждали ответ, текст могли дописать: очищаем только отправленное.
        setDraft((current) => (current.trim() === text ? "" : current));
        setPhoto(undefined);
        setFiles([]);
        setAttachmentError(null);
        if (fileInput.current) fileInput.current.value = "";
    };

    const addFiles = (selected: File[]) => {
        const problems: string[] = [];
        let nextPhoto = photo;
        const nextFiles = [...files];

        for (const file of selected) {
            if (isPhotoFile(file)) {
                if (nextPhoto) {
                    problems.push(chatMessages.photoPerMessage);
                    continue;
                }
                if (photosLeft <= 0) {
                    problems.push(chatMessages.photosPerDialog);
                    continue;
                }
                if (file.size > ATTACHMENT_LIMITS.photoBytes) {
                    problems.push(chatMessages.photoSize);
                    continue;
                }
                nextPhoto = file;
                continue;
            }

            if (nextFiles.length >= ATTACHMENT_LIMITS.filesPerMessage) {
                problems.push(chatMessages.filesPerMessage);
                continue;
            }
            if (filesLeft <= 0) {
                problems.push(chatMessages.filesPerDialog);
                continue;
            }
            if (file.size > ATTACHMENT_LIMITS.fileBytes) {
                problems.push(chatMessages.fileSize);
                continue;
            }
            nextFiles.push(file);
        }

        setPhoto(nextPhoto);
        setFiles(nextFiles);
        setAttachmentError(problems.length > 0 ? problems.join("\n") : null);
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
            {(photo || files.length > 0) && (
                <ul aria-label="Выбранные вложения" className="flex flex-wrap gap-2">
                    {photo && (
                        <li>
                            <AttachmentChip
                                name={photo.name}
                                size={photo.size}
                                onRemove={() => setPhoto(undefined)}
                            />
                        </li>
                    )}
                    {files.map((file) => (
                        <li key={`${file.name}:${file.size}`}>
                            <AttachmentChip
                                name={file.name}
                                size={file.size}
                                onRemove={() =>
                                    setFiles((current) =>
                                        current.filter(
                                            (item) => item !== file,
                                        ),
                                    )
                                }
                            />
                        </li>
                    ))}
                </ul>
            )}
            {attachmentError && (
                <p
                    role="alert"
                    className="text-caption whitespace-pre-line text-link"
                >
                    {attachmentError}
                </p>
            )}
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
            <input
                ref={fileInput}
                type="file"
                multiple
                className="hidden"
                aria-label="Прикрепить файлы"
                onChange={(event) => {
                    addFiles(Array.from(event.target.files ?? []));
                    event.target.value = "";
                }}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-1">
                    <button
                        type="button"
                        onClick={() => fileInput.current?.click()}
                        className="min-h-12 self-start rounded-control border border-line px-4 font-semibold hover:border-ink-muted"
                    >
                        Прикрепить
                    </button>
                    <p className="text-label text-ink-muted">
                        Референсы: {photosLeft} · файлы: {filesLeft}
                    </p>
                </div>
                <Button type="submit" disabled={!canSend}>
                    {pending ? "Отправляем…" : "Отправить"}
                </Button>
            </div>
            <p className="text-label text-ink-muted">
                Enter — отправить, Shift+Enter — новая строка. Фото до 10 МБ,
                файл до 20 МБ.
            </p>
        </form>
    );
};

/** Выбранный файл: имя, размер и удаление до отправки. */
function AttachmentChip({
    name,
    size,
    onRemove,
}: {
    name: string;
    size: number;
    onRemove: () => void;
}) {
    return (
        <span className="inline-flex max-w-full items-center gap-2 rounded-control border border-line px-3 py-1 text-caption">
            <span className="max-w-56 truncate">{name}</span>
            <span className="text-ink-muted">{formatSize(size)}</span>
            <button
                type="button"
                onClick={onRemove}
                aria-label={`Убрать ${name}`}
                className="font-semibold text-link"
            >
                ×
            </button>
        </span>
    );
}
