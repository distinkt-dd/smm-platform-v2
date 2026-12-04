import { useEffect, useId, useRef, useState } from "react";
import {
  getTelegram,
  publishTelegram,
  startTelegram,
  updateTelegram,
  type TelegramStatus,
} from "../../entities/telegram-connection/api";
import { Button, LoadingSkeleton } from "../../shared/ui";
import { ConfirmationDialog } from "../../shared/ui/confirmation-dialog";

type Action =
  | { type: "confirm"; chatId: string; title: string }
  | { type: "disconnect"; title: string }
  | { type: "publish"; chatId: string; title: string; text: string };

const secondary =
  "min-h-12 rounded-control border border-line px-4 font-semibold disabled:opacity-50";

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Не удалось выполнить действие.";
}

export function TelegramConnection() {
  const titleId = useId();
  const textId = useId();
  const [status, setStatus] = useState<TelegramStatus>();
  const [botUrl, setBotUrl] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [text, setText] = useState("");
  const [action, setAction] = useState<Action>();
  const busyRef = useRef(false);
  const previous = useRef<{ id: string; chatId: string; text: string }>(null);
  const connection = status?.connection;

  useEffect(() => {
    let active = true;
    void getTelegram().then(
      (current) => {
        if (active) setStatus(current);
      },
      (err: unknown) => {
        if (active) setError(errorMessage(err));
      },
    );
    return () => {
      active = false;
    };
  }, []);

  const waiting = Boolean(
    botUrl || (status?.pending && !status.pending.chatId),
  );
  useEffect(() => {
    if (!waiting) return;
    let active = true;
    const timer = window.setInterval(() => {
      void getTelegram().then(
        (current) => {
          if (active && !busyRef.current) setStatus(current);
        },
        () => undefined,
      );
    }, 2000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [waiting]);

  async function run(work: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await work();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function submit(selected: Action) {
    if (selected.type === "publish") {
      const prior = previous.current;
      const id =
        prior?.chatId === selected.chatId && prior.text === selected.text
          ? prior.id
          : crypto.randomUUID();
      previous.current = { id, chatId: selected.chatId, text: selected.text };
      const result = await publishTelegram(selected.chatId, id, selected.text);
      if (result.status !== "UNKNOWN") previous.current = null;
      if (result.status === "PUBLISHED") {
        setText("");
        setNotice("Пост опубликован в Telegram.");
      } else if (result.status === "REJECTED") {
        setError(
          "Telegram отклонил публикацию. Проверьте права бота и повторите.",
        );
      } else {
        setError(
          "Telegram не подтвердил результат. Проверьте чат перед новой публикацией.",
        );
      }
    } else {
      setStatus(
        await updateTelegram(
          selected.type,
          selected.type === "confirm" ? selected.chatId : undefined,
        ),
      );
      setBotUrl(undefined);
    }
    setAction(undefined);
  }

  const pending = status?.pending;
  return (
    <section
      aria-labelledby={titleId}
      className="flex min-w-0 flex-col gap-4 border-t border-line pt-5"
    >
      <h2 id={titleId}>Telegram</h2>
      {!status && !error && (
        <LoadingSkeleton
          label="Проверяем подключение…"
          blocks={["h-5 w-40", "h-12 w-32"]}
        />
      )}
      {!status && error && (
        <Button
          disabled={busy}
          onClick={() => void run(async () => setStatus(await getTelegram()))}
        >
          Повторить
        </Button>
      )}
      {status && !status.configured && (
        <p className="text-ink-muted">Бот Telegram пока не настроен.</p>
      )}
      {connection && (
        <p className="break-words font-semibold">{connection.title}</p>
      )}
      {status?.configured && (
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const { url } = await startTelegram();
                setStatus(await getTelegram());
                setBotUrl(url);
              })
            }
          >
            {connection ? "Выбрать другой чат" : "Подключить Telegram"}
          </Button>
          {connection && (
            <button
              type="button"
              className={secondary}
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  setStatus(await updateTelegram("check", connection.chatId));
                  setNotice("Бот может публиковать в этот чат.");
                })
              }
            >
              Проверить доступ
            </button>
          )}
          {connection && (
            <button
              type="button"
              className={secondary}
              disabled={busy}
              onClick={() => {
                setError("");
                setAction({ type: "disconnect", title: connection.title });
              }}
            >
              Отключить
            </button>
          )}
        </div>
      )}
      {botUrl && !pending?.chatId && (
        <p className="text-ink-muted">
          <a
            className="font-semibold text-link underline"
            href={botUrl}
            target="_blank"
            rel="noreferrer"
          >
            Открыть бота в Telegram
          </a>{" "}
          и выбрать канал или группу. Затем вернитесь к профилю.
        </p>
      )}
      {pending?.error && <p role="alert">{pending.error}</p>}
      {pending?.chatId && pending.title && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="min-w-0 break-words">Выбран чат «{pending.title}».</p>
          <Button
            disabled={busy}
            onClick={() => {
              if (!pending.chatId || !pending.title) return;
              setError("");
              setAction({
                type: "confirm",
                chatId: pending.chatId,
                title: pending.title,
              });
            }}
          >
            Подтвердить привязку
          </Button>
        </div>
      )}
      {connection && status.configured && (
        <form
          className="flex flex-col items-start gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!text.trim()) return;
            setError("");
            setAction({
              type: "publish",
              chatId: connection.chatId,
              title: connection.title,
              text: text.trim(),
            });
          }}
        >
          <label htmlFor={textId} className="font-semibold">
            Текст поста
          </label>
          <textarea
            id={textId}
            className="w-full rounded-control border border-line bg-surface p-3"
            rows={4}
            maxLength={4096}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <Button type="submit" disabled={busy || !text.trim()}>
            Опубликовать в Telegram
          </Button>
        </form>
      )}
      {notice && <p role="status">{notice}</p>}
      {error && !action && <p role="alert">{error}</p>}
      {action && (
        <ConfirmationDialog
          title={
            action.type === "confirm"
              ? "Подключить чат?"
              : action.type === "disconnect"
                ? "Отключить чат?"
                : "Опубликовать пост?"
          }
          description={
            action.type === "publish"
              ? `Пост будет отправлен в «${action.title}».`
              : `Выбран чат «${action.title}».`
          }
          confirmLabel={
            action.type === "confirm"
              ? "Подключить"
              : action.type === "disconnect"
                ? "Отключить"
                : "Опубликовать"
          }
          pending={busy}
          error={error}
          onConfirm={() => void run(() => submit(action))}
          onCancel={() => setAction(undefined)}
        />
      )}
    </section>
  );
}
