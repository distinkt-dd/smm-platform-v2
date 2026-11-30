import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";

type SidePanelProps = {
    title: string;
    onClose: () => void;
    children: ReactNode;
};

/**
 * Модальная панель для телефона: список диалогов не помещается рядом с чатом.
 * Нативное окно даёт Escape, возврат фокуса и блокировку фона без отдельного кода.
 */
export const SidePanel = ({ title, onClose, children }: SidePanelProps) => {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = ref.current;
        const previous =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
        dialog?.showModal();

        return () => {
            dialog?.close();
            if (previous?.isConnected) previous.focus();
        };
    }, []);

    return (
        <dialog
            ref={ref}
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            className="m-auto w-[calc(100%-2rem)] max-w-preview rounded-panel bg-surface p-6 text-ink shadow-raised backdrop:bg-ink/50"
        >
            <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                    <h2 id={titleId}>{title}</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-12 rounded-control border border-line px-4 font-semibold"
                    >
                        Закрыть
                    </button>
                </div>
                {children}
            </div>
        </dialog>
    );
};
