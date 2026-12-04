import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { attachmentUrl, type Attachment } from "../../entities/chat";
import { getTelegram, publishTelegram, scheduleTelegram, type ScheduledPublication, type TelegramStatus } from "../../entities/telegram-connection/api";
import { getVkConnection, type VkConnectionStatus } from "../../entities/vk-connection/api";
import { ApiHttpError } from "../../shared/api/api";
import { Button, LoadingSkeleton } from "../../shared/ui";

type Props = {
    dialogId: string;
    initialText: string;
    initialPhotoIds?: string[];
    photos: Attachment[];
    onClose: () => void;
};
type Result = Awaited<ReturnType<typeof publishTelegram>>["status"];

export function PublishDraft({ dialogId, initialText, initialPhotoIds, photos, onClose }: Props) {
    const dialog = useRef<HTMLDialogElement>(null);
    const requestId = useRef<string | null>(null);
    const sending = useRef(false);
    const [text, setText] = useState(initialText);
    const [photoIds, setPhotoIds] = useState(() =>
        (initialPhotoIds ?? photos.map(({ id }) => id)).filter((id) =>
            photos.some((photo) => photo.id === id),
        ),
    );
    const [platform, setPlatform] = useState<"telegram" | "vk">("telegram");
    const [telegram, setTelegram] = useState<TelegramStatus>();
    const [vk, setVk] = useState<VkConnectionStatus>();
    const [loading, setLoading] = useState(true);
    const [pending, setPending] = useState(false);
    const [retrying, setRetrying] = useState(false);
    const [result, setResult] = useState<Result>();
    const [error, setError] = useState("");
    const [copied, setCopied] = useState(false);
    const [schedule, setSchedule] = useState(false);
    const [dateTime, setDateTime] = useState("");
    const [scheduled, setScheduled] = useState<ScheduledPublication>();

    useEffect(() => {
        const element = dialog.current;
        const trigger = document.activeElement;
        element?.showModal();
        let active = true;
        void Promise.allSettled([getTelegram(), getVkConnection()]).then(([tg, vkStatus]) => {
            if (!active) return;
            if (tg.status === "fulfilled") setTelegram(tg.value);
            if (vkStatus.status === "fulfilled") setVk(vkStatus.value);
            setLoading(false);
        });
        return () => {
            active = false;
            element?.close();
            if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
        };
    }, []);

    const destination = telegram?.configured ? telegram.connection : null;
    const vkDestination = vk?.configured && vk.connection?.status === "CONNECTED"
        ? vk.connection
        : null;
    const trimmed = text.trim();
    const limit = photoIds.length ? 1024 : 4096;
    const length = photoIds.length ? Array.from(trimmed).length : trimmed.length;
    const locked = Boolean(scheduled) || pending || retrying || result === "PUBLISHED" || result === "UNKNOWN";
    const orderedPhotos = [
        ...photoIds.flatMap((id) => photos.filter((photo) => photo.id === id)),
        ...photos.filter(({ id }) => !photoIds.includes(id)),
    ];

    async function send() {
        if (!destination || !trimmed || length > limit || scheduled || sending.current) return;
        const chosenTime = new Date(dateTime);
        if (schedule && !retrying && !(chosenTime.getTime() > Date.now())) {
            setError("Выберите дату и время в будущем.");
            return;
        }
        sending.current = true;
        requestId.current ??= crypto.randomUUID();
        setPending(true);
        setRetrying(false);
        setError("");
        try {
            if (schedule) {
                setScheduled(await scheduleTelegram({
                    id: requestId.current, chatId: destination.chatId, text: trimmed,
                    dialogId, photoIds, scheduledAt: chosenTime.toISOString(),
                }));
                return;
            }
            const publication = await publishTelegram(destination.chatId, requestId.current, trimmed, { dialogId, photoIds });
            setResult(publication.status);
            if (publication.status === "REJECTED") requestId.current = null;
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Не удалось получить результат публикации.");
            if (reason instanceof ApiHttpError && reason.status < 500) requestId.current = null;
            else setRetrying(true);
        } finally {
            sending.current = false;
            setPending(false);
        }
    }

    async function copy() {
        try {
            await navigator.clipboard.writeText(trimmed);
            setCopied(true);
            setError("");
        } catch {
            setError("Не удалось скопировать текст. Его можно выделить и скопировать вручную.");
        }
    }

    return (
        <dialog
            ref={dialog}
            aria-label="Публикация из диалога"
            className="m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-preview overflow-auto rounded-panel bg-surface p-6 text-ink shadow-raised backdrop:bg-ink/50"
            onCancel={(event) => {
                event.preventDefault();
                if (!sending.current) onClose();
            }}
        >
            <form className="flex flex-col gap-4" onSubmit={(event) => {
                event.preventDefault();
                if (platform === "telegram") void send();
            }}>
                <h2 className="font-semibold">Публикация из диалога</h2>
                <label className="flex flex-col gap-2">
                    Площадка
                    <select className="rounded-control border border-line p-3" value={platform} disabled={pending || retrying || Boolean(scheduled)}
                        onChange={(event) => {
                            setPlatform(event.currentTarget.value === "vk" ? "vk" : "telegram");
                            setError("");
                        }}>
                        <option value="telegram">Telegram</option>
                        <option value="vk">ВКонтакте</option>
                    </select>
                </label>
                {loading ? <LoadingSkeleton label="Загружаем подключения…" blocks={["h-12 w-full"]} /> : platform === "telegram" ? (
                    destination ? <p>Получатель: {destination.title}</p> :
                        <p>{!telegram ? "Не удалось проверить подключение Telegram." : !telegram.configured ?
                            "Бот Telegram не настроен." : "Подключите канал или группу."}{" "}
                            <Link className="underline" to="/profile">Открыть профиль</Link>
                        </p>
                ) : vkDestination ? (
                    <p>Скопируйте текст и опубликуйте его на странице {vkDestination.displayName}. Для отправки из приложения требуется доступ VK к стене.</p>
                ) : (
                    <p>{!vk ? "Не удалось проверить подключение ВКонтакте." : "Подключите ВКонтакте."}{" "}
                        <Link className="underline" to="/profile">Открыть профиль</Link>
                    </p>
                )}
                {platform === "telegram" && photos.length > 0 && (
                    <fieldset disabled={locked} className="min-w-0">
                        <legend className="mb-2 font-semibold">Фото для Telegram · {photoIds.length}</legend>
                        <div className="flex flex-wrap gap-2">
                            {orderedPhotos.map((photo) => (
                                <label key={photo.id} className="flex max-w-full items-center gap-2 rounded-control border border-line p-2 text-caption">
                                    <input type="checkbox" checked={photoIds.includes(photo.id)} onChange={(event) => {
                                        const checked = event.currentTarget.checked;
                                        setPhotoIds((previous) => checked ? [...previous, photo.id] : previous.filter((id) => id !== photo.id));
                                    }} />
                                    <img src={attachmentUrl(photo.url)} alt="" className="size-12 rounded-control object-cover" />
                                    <span className="break-all">{photo.fileName}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                )}
                <label className="flex flex-col gap-2">
                    {platform === "telegram" && photoIds.length > 0 ? "Подпись под фото" : "Текст публикации"}
                    <textarea className="min-h-36 rounded-control border border-line p-3"
                        value={text} readOnly={locked}
                        onChange={(event) => {
                            setText(event.currentTarget.value);
                            setCopied(false);
                            setError("");
                        }} />
                </label>
                {platform === "telegram" && (
                    <>
                        <p className="text-caption">{length} / {limit}</p>
                        {length > limit && <p role="alert">Сократите {photoIds.length ? "подпись к фото" : "текст"} до {limit} символов.</p>}
                        {result === "PUBLISHED" && <p role="status">Опубликовано в Telegram.</p>}
                        {result === "REJECTED" && <p role="alert">Telegram отклонил публикацию. Проверьте права бота и выбранные файлы.</p>}
                        {result === "UNKNOWN" && <p role="alert">Telegram не подтвердил отправку. Проверьте чат перед новой публикацией.</p>}
                    </>
                )}
                {platform === "telegram" && destination && !scheduled && result !== "PUBLISHED" && result !== "UNKNOWN" && (
                    <fieldset disabled={locked} className="flex min-w-0 flex-col gap-2">
                        <label className="flex min-h-11 items-center gap-2">
                            <input type="checkbox" checked={schedule} onChange={(event) => {
                                setSchedule(event.currentTarget.checked);
                                setResult(undefined);
                                setError("");
                            }} />
                            Запланировать публикацию
                        </label>
                        {schedule && (
                            <label className="flex flex-col gap-2">
                                Дата и время ({Intl.DateTimeFormat().resolvedOptions().timeZone})
                                <input type="datetime-local" required value={dateTime}
                                    className="w-full min-w-0 rounded-control border border-line p-3"
                                    onChange={(event) => setDateTime(event.currentTarget.value)} />
                            </label>
                        )}
                    </fieldset>
                )}
                {scheduled && (
                    <p role="status">
                        Публикация добавлена в расписание.{" "}
                        <Link className="underline" to={`/calendar?date=${encodeURIComponent(scheduled.scheduledAt)}`}>Открыть календарь</Link>
                    </p>
                )}
                {copied && platform === "vk" && <p role="status">Текст скопирован.</p>}
                {error && <p role="alert">{error}</p>}
                <div className="flex flex-wrap gap-2">
                    <Button disabled={pending} onClick={onClose}>Закрыть</Button>
                    {platform === "telegram" && destination && !scheduled && result !== "PUBLISHED" && result !== "UNKNOWN" && (
                        <Button type="submit" disabled={pending || !trimmed || length > limit}>
                            {pending ? (schedule ? "Сохраняем…" : "Отправляем…") : retrying ? "Повторить запрос" : schedule ? "Добавить в расписание" : "Опубликовать в Telegram"}
                        </Button>
                    )}
                    {platform === "vk" && vkDestination && (
                        <>
                            <Button disabled={!trimmed} onClick={() => void copy()}>Скопировать текст</Button>
                            <a className="self-center underline" href={vkDestination.url} target="_blank" rel="noreferrer">Открыть ВКонтакте</a>
                        </>
                    )}
                </div>
            </form>
        </dialog>
    );
}
