import { useEffect, useRef } from "react";
import {
    loadChatThunk,
    sendMessageThunk,
    startNewDialog,
} from "../../entities/chat";
import { useAppDispatch, useAppSelector } from "../../shared/store";
import { Button } from "../../shared/ui";
import { ChatComposer, ChatFeed } from "../../widgets/chat";

/**
 * Экран `/`: последний диалог открывается сам, пустой список показывает
 * пустое состояние. История и отправка живут в `state.chat`, поэтому ответ
 * сервера дополняет ленту без повторной загрузки.
 */
export const ChatPage = () => {
    const dispatch = useAppDispatch();
    const chat = useAppSelector((state) => state.chat);
    const started = useRef(false);

    useEffect(() => {
        // StrictMode запускает эффект дважды: повторный запрос не нужен.
        if (started.current) return;
        started.current = true;
        void dispatch(loadChatThunk());
    }, [dispatch]);

    const load = chat.requests.load;
    const send = chat.requests.send;
    const loading = load.status === "pending";
    const loadError = load.status === "rejected" ? load.error : null;
    const ready = load.status === "fulfilled";

    return (
        <section className="mx-auto flex w-full min-w-0 max-w-3xl flex-1 flex-col gap-6">
            <div className="flex flex-col gap-2">
                <h1>Диалог</h1>
                <p className="text-ink-muted">
                    Опишите задачу — начнём с первого сообщения.
                </p>
            </div>
            {loading && (
                <p role="status" className="text-caption text-ink-muted">
                    Загружаем историю…
                </p>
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
            {ready && (
                <>
                    <ChatFeed
                        messages={chat.messages}
                        missing={chat.dialogMissing}
                        onStartNew={() => {
                            dispatch(startNewDialog());
                        }}
                    />
                    <div className="sticky bottom-[calc(3.5rem_+_env(safe-area-inset-bottom))] z-0 bg-surface pt-3 phone:bottom-0">
                        <ChatComposer
                            pending={send.status === "pending"}
                            error={send.error}
                            onSend={async (text, clientId) => {
                                const result = await dispatch(
                                    sendMessageThunk({
                                        dialogId: chat.activeDialogId,
                                        text,
                                        clientId,
                                    }),
                                );

                                return sendMessageThunk.fulfilled.match(result);
                            }}
                        />
                    </div>
                </>
            )}
        </section>
    );
};
