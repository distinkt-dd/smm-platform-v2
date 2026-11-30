import type { DialogSummary } from "../../entities/chat";
import { Button } from "../../shared/ui";
import { formatDateTime, WORK_TYPE_LABELS } from "./labels";

type DialogListProps = {
    dialogs: DialogSummary[];
    activeDialogId: string | null;
    disabled?: boolean;
    onCreate: () => void;
    onSelect: (dialogId: string) => void;
};

/**
 * История диалогов: активный выделен, у каждого видны тип работы и время
 * последней активности. Список не прокручивается отдельно — он часть страницы.
 */
export const DialogList = ({
    dialogs,
    activeDialogId,
    disabled = false,
    onCreate,
    onSelect,
}: DialogListProps) => (
    <div className="flex min-w-0 flex-col gap-3">
        <Button onClick={onCreate} disabled={disabled}>
            Новый диалог
        </Button>
        {dialogs.length === 0 ? (
            <p className="text-caption text-ink-muted">
                Пока нет диалогов. Создайте первый — у него будет название,
                описание и тип работы.
            </p>
        ) : (
            <ul className="flex flex-col gap-2">
                {dialogs.map((dialog) => {
                    const active = dialog.id === activeDialogId;

                    return (
                        <li key={dialog.id}>
                            <button
                                type="button"
                                onClick={() => onSelect(dialog.id)}
                                disabled={disabled}
                                aria-current={active ? "true" : undefined}
                                className={`flex w-full min-w-0 flex-col gap-1 rounded-control border px-3 py-3 text-left motion-safe:transition-colors motion-safe:duration-150 disabled:opacity-50 ${
                                    active
                                        ? "border-ink bg-surface-muted"
                                        : "border-line hover:border-ink-muted"
                                }`}
                            >
                                <span className="w-full truncate font-semibold">
                                    {dialog.title}
                                </span>
                                <span className="text-label text-ink-muted">
                                    {WORK_TYPE_LABELS[dialog.workType]}
                                    {formatDateTime(dialog.updatedAt)
                                        ? ` · ${formatDateTime(dialog.updatedAt)}`
                                        : ""}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        )}
    </div>
);
