import { apiRequest, requireResponse, type ApiRequestBody } from "../../shared/api/api";

type Chat = { chatId: string; title: string; kind: string };

export type TelegramStatus = {
  configured: boolean;
  connection: Chat | null;
  pending: {
    chatId: string | null;
    title: string | null;
    error: string | null;
  } | null;
};

type Publication = {
  status: "PUBLISHED" | "REJECTED" | "UNKNOWN";
  messageId: string | null;
};

const endpoint = "/social/telegram";

export function getTelegram() {
  return requireResponse(apiRequest<TelegramStatus>(endpoint));
}

function post<T>(action: string, body: ApiRequestBody = {}) {
  return requireResponse(
    apiRequest<T>(`${endpoint}/${action}`, { method: "POST", body }),
  );
}

export function startTelegram() {
  return post<{ url: string }>("start");
}

export function updateTelegram(
  action: "confirm" | "check" | "disconnect",
  chatId?: string,
) {
  return post<TelegramStatus>(action, chatId ? { chatId } : {});
}

export function publishTelegram(chatId: string, id: string, text: string, media?: { dialogId: string; photoIds: string[] }) {
  return post<Publication>("publish", { chatId, id, text, ...media });
}
