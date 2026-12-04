import { useRef, useState } from "react";
import { attachmentUrl, type Attachment } from "../../entities/chat";
import { createPostDraft } from "../../entities/post/api/create-draft";
import { Button } from "../../shared/ui";
import { ChatIconButton } from "./ChatIconButton";
import { PublishDraft } from "./PublishDraft";

type Props = {
    dialogId: string;
    messageId: string;
    initialText: string;
    photos: { id: string; role: string }[];
    photoIds?: string[];
    attachments: Attachment[];
};

export function GeneratedDraft({
    dialogId,
    messageId,
    initialText,
    photos,
    photoIds,
    attachments,
}: Props) {
    const [text, setText] = useState(initialText);
    const [editing, setEditing] = useState(false);
    const [pending, setPending] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState("");
    const [publishing, setPublishing] = useState(false);
    const saving = useRef(false);

    async function save() {
        if (saving.current) return;
        saving.current = true;
        setPending(true);
        setError("");
        try {
            const savedPost = await createPostDraft(messageId, text.trim());
            setText(savedPost.text);
            setEditing(true);
            setSaved(true);
        } catch (reason) {
            setError(
                reason instanceof Error
                    ? reason.message
                    : "Не удалось сохранить черновик.",
            );
        } finally {
            saving.current = false;
            setPending(false);
        }
    }

    return (
        <div className="flex w-full max-w-prose flex-col gap-3 text-caption">
            {photos.length > 0 && (
                <ol
                    aria-label="Рекомендуемый порядок фото"
                    className="flex list-decimal flex-col gap-2 pl-6"
                >
                    {photos.map(({ id, role }) => {
                        const photo = attachments.find(
                            (item) => item.id === id,
                        );
                        return (
                            <li key={id} className="break-words">
                                {photo && (
                                    <a
                                        className="mr-2 align-middle underline"
                                        href={attachmentUrl(photo.url)}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        {photo.fileName}
                                    </a>
                                )}
                                {role}
                            </li>
                        );
                    })}
                </ol>
            )}
            {editing && (
                <label className="flex flex-col gap-2">
                    Текст черновика
                    <textarea
                        className="min-h-28 rounded-control border border-line p-3"
                        value={text}
                        maxLength={2000}
                        readOnly={pending || saved}
                        onChange={(event) => setText(event.currentTarget.value)}
                    />
                </label>
            )}
            {error && <p role="alert">{error}</p>}
            {saved ? (
                <p role="status">Черновик сохранён.</p>
            ) : (
                <div className="flex flex-wrap gap-2">
                    {!editing && (
                        <ChatIconButton
                            icon="edit"
                            label="Изменить текст черновика"
                            onClick={() => setEditing(true)}
                            disabled={pending}
                        />
                    )}
                    <Button
                        disabled={pending || !text.trim()}
                        onClick={() => void save()}
                    >
                        {pending ? "Сохраняем…" : "Сохранить как черновик"}
                    </Button>
                </div>
            )}
            <Button className="self-start" disabled={pending || !text.trim()} onClick={() => setPublishing(true)}>
                Опубликовать
            </Button>
            {publishing && (
                <PublishDraft
                    dialogId={dialogId}
                    initialText={text}
                    photos={attachments.filter(({ kind }) => kind === "PHOTO")}
                    initialPhotoIds={photoIds === undefined && photos.length === 0
                        ? undefined
                        : [...new Set([...photos.map(({ id }) => id), ...(photoIds ?? [])])]}
                    onClose={() => setPublishing(false)}
                />
            )}
        </div>
    );
}
