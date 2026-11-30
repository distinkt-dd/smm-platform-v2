import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
    dialogSchema,
    type ChatRequestError,
    type DialogRequest,
    type DialogSummary,
    type WorkType,
} from "../../entities/chat";
import { validate, type ValidationErrors } from "../../shared/lib/validate";
import { Button, Input, Textarea } from "../../shared/ui";
import { WORK_TYPE_OPTIONS } from "./labels";

type DialogFormModalProps = {
    mode: "create" | "edit";
    initial?: DialogSummary | null;
    pending: boolean;
    error: ChatRequestError | null;
    onSubmit: (values: DialogRequest) => void;
    onClose: () => void;
};

/**
 * Создание и правка диалога одной формой: название, описание и тип работы.
 * Окно нативное: Escape и возврат фокуса работают без отдельного кода.
 */
export const DialogFormModal = ({
    mode,
    initial,
    pending,
    error,
    onSubmit,
    onClose,
}: DialogFormModalProps) => {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const [values, setValues] = useState<DialogRequest>({
        title: initial?.title ?? "",
        description: initial?.description ?? "",
        workType: initial?.workType ?? "POST",
    });
    const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});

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

    const serverFields =
        error?.kind === "validation" ? error.fields : ({} as ValidationErrors);
    const formError =
        error?.kind === "validation"
            ? serverFields[""]
            : error
              ? error.message
              : undefined;

    const errors = { ...serverFields, ...fieldErrors };

    const update = (field: keyof DialogRequest, value: string) => {
        setValues((current) => ({ ...current, [field]: value }));
        setFieldErrors((current) => {
            const next = { ...current };
            delete next[field];
            return next;
        });
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (pending) return;

        const result = validate(dialogSchema, values);
        if (!result.success) {
            setFieldErrors(result.errors);
            return;
        }

        setFieldErrors({});
        onSubmit({
            title: result.data.title,
            description: result.data.description,
            workType: result.data.workType as WorkType,
        });
    };

    return (
        <dialog
            ref={ref}
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                if (!pending) onClose();
            }}
            className="m-auto w-[calc(100%-2rem)] max-w-preview rounded-panel bg-surface p-6 text-ink shadow-raised backdrop:bg-ink/50"
        >
            <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
                <div className="flex flex-col gap-2">
                    <h2 id={titleId}>
                        {mode === "create" ? "Новый диалог" : "Изменить диалог"}
                    </h2>
                    <p className="text-caption text-ink-muted">
                        Поля можно изменить позже, диалог — удалить.
                    </p>
                </div>
                <Input
                    label="Название"
                    value={values.title}
                    autoFocus
                    maxLength={60}
                    error={errors.title}
                    placeholder="Например, сторис про уход"
                    onChange={(event) => update("title", event.target.value)}
                />
                <Textarea
                    label="Описание"
                    rows={3}
                    maxLength={500}
                    value={values.description}
                    error={errors.description}
                    placeholder="Что нужно сделать и на что обратить внимание"
                    onChange={(event) =>
                        update("description", event.target.value)
                    }
                />
                <fieldset className="flex flex-col gap-2">
                    <legend className="text-caption font-medium">
                        Что создаём
                    </legend>
                    <div className="flex flex-wrap gap-3">
                        {WORK_TYPE_OPTIONS.map((option) => (
                            <label
                                key={option.value}
                                className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-control border px-4 font-semibold motion-safe:transition-colors motion-safe:duration-150 ${
                                    values.workType === option.value
                                        ? "border-ink bg-surface-muted"
                                        : "border-line"
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="workType"
                                    value={option.value}
                                    checked={values.workType === option.value}
                                    disabled={pending}
                                    onChange={() =>
                                        update("workType", option.value)
                                    }
                                    className="h-4 w-4 accent-ink"
                                />
                                {option.label}
                            </label>
                        ))}
                    </div>
                </fieldset>
                {formError && (
                    <p
                        role="alert"
                        className="text-caption whitespace-pre-line text-link"
                    >
                        {formError}
                    </p>
                )}
                <div className="flex flex-col-reverse gap-3 phone:flex-row phone:justify-end">
                    <button
                        type="button"
                        disabled={pending}
                        onClick={onClose}
                        className="min-h-12 rounded-control border border-line px-5 font-semibold disabled:opacity-50"
                    >
                        Отмена
                    </button>
                    <Button type="submit" disabled={pending}>
                        {pending
                            ? "Сохраняем…"
                            : mode === "create"
                              ? "Создать диалог"
                              : "Сохранить"}
                    </Button>
                </div>
            </form>
        </dialog>
    );
};
