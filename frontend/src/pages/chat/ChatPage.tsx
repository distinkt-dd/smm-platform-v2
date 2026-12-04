import { useEffect, useRef, useState } from "react";
import { ChatIconButton } from "../../widgets/chat/ChatIconButton";
import { PostGenerationForm } from "../../widgets/chat/PostGenerationForm";
import {
    ATTACHMENT_LIMITS,
    clearDialogForm,
    createDialogThunk,
    loadChatThunk,
    openDialogThunk,
    removeDialogThunk,
    sendMessageThunk,
    updateDialogThunk,
    type DialogRequest,
    type DialogSummary,
} from "../../entities/chat";
import { useAppDispatch, useAppSelector } from "../../shared/store";
import { Button, LoadingSkeleton } from "../../shared/ui";
import { ConfirmationDialog } from "../../shared/ui/confirmation-dialog";
import {
    ChatComposer,
    ChatFeed,
    DialogFormModal,
    DialogList,
    SidePanel,
    WORK_TYPE_LABELS,
} from "../../widgets/chat";

type DialogFormState =
    | { mode: "create" }
    | { mode: "edit"; dialog: DialogSummary };

/**
 * Экран `/`: список диалогов слева, открытый диалог справа. Последний диалог
 * открывается сам, пустой список показывает создание. История, правка и
 * удаление живут в `state.chat`, поэтому ответ сервера дополняет ленту без
 * повторной загрузки.
 */
export const ChatPage = () => {
    const dispatch = useAppDispatch();
    const chat = useAppSelector((state) => state.chat);
    const [form, setForm] = useState<DialogFormState | null>(null);
    const [deleting, setDeleting] = useState<DialogSummary | null>(null);
    const [listOpen, setListOpen] = useState(false);
    const started = useRef(false);

    useEffect(() => {
        // StrictMode запускает эффект дважды: повторный запрос не нужен.
        if (started.current) return;
        started.current = true;
        void dispatch(loadChatThunk());
    }, [dispatch]);

    const load = chat.requests.load;
    const loading = load.status === "idle" || load.status === "pending";
    const ready = load.status === "fulfilled";
    const active =
        chat.dialogs.find((dialog) => dialog.id === chat.activeDialogId) ?? null;
    const busy =
        chat.requests.create.status === "pending" ||
        chat.requests.update.status === "pending" ||
        chat.requests.delete.status === "pending";

    // Лимиты считаются по всей ленте открытого диалога: они общие на диалог.
    const used = chat.messages.reduce(
        (totals, message) => {
            for (const attachment of message.attachments) {
                if (attachment.kind === "PHOTO") totals.photos += 1;
                else totals.files += 1;
            }
            return totals;
        },
        { photos: 0, files: 0 },
    );

    const openCreate = () => {
        dispatch(clearDialogForm("create"));
        setListOpen(false);
        setForm({ mode: "create" });
    };

    const openEdit = (dialog: DialogSummary) => {
        dispatch(clearDialogForm("update"));
        setForm({ mode: "edit", dialog });
    };

    const selectDialog = (dialogId: string) => {
        setListOpen(false);
        if (dialogId === chat.activeDialogId) return;
        void dispatch(openDialogThunk({ dialogId }));
    };

    const submitForm = async (values: DialogRequest) => {
        if (form?.mode === "edit") {
            const result = await dispatch(
                updateDialogThunk({ dialogId: form.dialog.id, values }),
            );
            if (updateDialogThunk.fulfilled.match(result)) setForm(null);
            return;
        }

        const result = await dispatch(createDialogThunk(values));
        if (createDialogThunk.fulfilled.match(result)) setForm(null);
    };

    const confirmDelete = async () => {
        if (!deleting) return;
        const result = await dispatch(
            removeDialogThunk({ dialogId: deleting.id }),
        );
        if (!removeDialogThunk.fulfilled.match(result)) return;

        setDeleting(null);
        // Открываем следующий диалог или пустое состояние.
        void dispatch(loadChatThunk());
    };

    const loadError = load.status === "rejected" ? load.error : null;
    const list = loading && chat.dialogs.length === 0 ? (
        <LoadingSkeleton
            label="Загружаем диалоги…"
            blocks={["h-16 w-full", "h-16 w-full", "h-16 w-full"]}
        />
    ) : (
        <DialogList
            dialogs={chat.dialogs}
            activeDialogId={chat.activeDialogId}
            disabled={busy || loading}
            onCreate={openCreate}
            onSelect={selectDialog}
        />
    );

    return (
        <section className="mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col gap-6 phone:flex-row phone:gap-8">
            <aside className="hidden phone:flex phone:w-64 phone:shrink-0 phone:flex-col phone:gap-3">
                <h2 className="text-caption font-semibold">Диалоги</h2>
                {list}
            </aside>
            <div className="flex min-w-0 flex-1 flex-col gap-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                    <div className="flex min-w-0 flex-col gap-2">
                        <button
                            type="button"
                            onClick={() => setListOpen(true)}
                            className="self-start text-caption font-semibold text-link phone:hidden"
                        >
                            Диалоги ({chat.dialogs.length})
                        </button>
                        <h1 className="break-words">
                            {active ? active.title : "Диалог"}
                        </h1>
                        {active && (
                            <p className="text-caption text-ink-muted">
                                {WORK_TYPE_LABELS[active.workType]}
                                {active.description
                                    ? ` · ${active.description}`
                                    : ""}
                            </p>
                        )}
                    </div>
                    {active && (
                        <div className="flex shrink-0 gap-2">
                            <ChatIconButton
                                icon="edit"
                                label="Изменить контекст диалога"
                                onClick={() => openEdit(active)}
                                disabled={busy}
                            />
                            <ChatIconButton
                                icon="delete"
                                label="Удалить диалог"
                                onClick={() => setDeleting(active)}
                                disabled={busy}
                            />
                        </div>
                    )}
                </div>

                {loading && (
                    <LoadingSkeleton
                        label="Загружаем историю…"
                        blocks={[
                            "h-16 w-2/3 max-w-80 self-end",
                            "h-24 w-4/5 max-w-96",
                            "h-12 w-1/2 max-w-64 self-end",
                        ]}
                    />
                )}
                {loadError && (
                    <div role="alert" className="flex flex-col gap-3">
                        <p>{loadError.message}</p>
                        <Button
                            className="self-start"
                            onClick={() => {
                                void dispatch(loadChatThunk());
                            }}
                        >
                            Повторить
                        </Button>
                    </div>
                )}
                {ready && !active && (
                    <div className="flex flex-1 flex-col justify-center gap-3">
                        <p className="text-ink-muted">
                            {chat.dialogMissing
                                ? "Диалог не найден. Создайте новый — введённые текст и файлы останутся в форме."
                                : "Выберите диалог слева или создайте первый: название, описание и тип работы."}
                        </p>
                        <Button className="self-start" onClick={openCreate}>
                            Создать диалог
                        </Button>
                    </div>
                )}
                {ready && active && (
                    <>
                        <ChatFeed
                            key={`feed-${active.id}`}
                            dialogId={active.id}
                            messages={chat.messages}
                        />
                        {active.workType === "POST" &&
                            chat.messages.some(
                                ({ role }) => role === "USER",
                            ) && (
                                <PostGenerationForm
                                    key={active.id}
                                    dialogId={active.id}
                                    messages={chat.messages}
                                    disabled={
                                        busy ||
                                        chat.requests.send.status === "pending"
                                    }
                                />
                            )}
                        <div className="sticky bottom-[calc(3.5rem_+_env(safe-area-inset-bottom))] z-0 bg-surface pt-3 phone:bottom-0">
                            <ChatComposer
                                dialogId={active.id}
                                pending={chat.requests.send.status === "pending"}
                                error={chat.requests.send.error}
                                photosLeft={
                                    ATTACHMENT_LIMITS.photosPerDialog -
                                    used.photos
                                }
                                filesLeft={
                                    ATTACHMENT_LIMITS.filesPerDialog -
                                    used.files
                                }
                                onSend={async (payload) => {
                                    const result = await dispatch(
                                        sendMessageThunk({
                                            dialogId: active.id,
                                            ...payload,
                                        }),
                                    );

                                    return sendMessageThunk.fulfilled.match(
                                        result,
                                    );
                                }}
                            />
                        </div>
                    </>
                )}
            </div>

            {listOpen && (
                <SidePanel title="Диалоги" onClose={() => setListOpen(false)}>
                    {list}
                </SidePanel>
            )}

            {form && (
                <DialogFormModal
                    mode={form.mode}
                    initial={form.mode === "edit" ? form.dialog : null}
                    pending={
                        form.mode === "edit"
                            ? chat.requests.update.status === "pending"
                            : chat.requests.create.status === "pending"
                    }
                    error={
                        form.mode === "edit"
                            ? chat.requests.update.error
                            : chat.requests.create.error
                    }
                    onSubmit={submitForm}
                    onClose={() => setForm(null)}
                />
            )}

            {deleting && (
                <ConfirmationDialog
                    title={`Удалить «${deleting.title}»?`}
                    description="Диалог, его сообщения и вложения будут удалены безвозвратно."
                    confirmLabel="Удалить диалог"
                    pending={chat.requests.delete.status === "pending"}
                    error={
                        chat.requests.delete.error
                            ? "Не удалось удалить диалог. Попробуйте ещё раз."
                            : undefined
                    }
                    onCancel={() => setDeleting(null)}
                    onConfirm={() => {
                        void confirmDelete();
                    }}
                />
            )}
        </section>
    );
};
