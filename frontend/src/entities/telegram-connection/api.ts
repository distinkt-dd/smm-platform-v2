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
export type ScheduledPublication = {
  id: string;
  scheduledAt: string;
  destination: string;
  text: string;
  status: "SCHEDULED" | "SENDING" | "PUBLISHED" | "REJECTED" | "UNKNOWN" | "CANCELLED";
};

export function scheduleTelegram(body: {
  id: string;
  chatId: string;
  text: string;
  dialogId: string;
  photoIds: string[];
  scheduledAt: string;
}) {
  return post<ScheduledPublication>("scheduled", body);
}

export function listScheduledTelegram(from: Date, to: Date) {
  const range = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
  return requireResponse(apiRequest<ScheduledPublication[]>(`${endpoint}/scheduled?${range}`));
}

export function cancelScheduledTelegram(id: string) {
  return requireResponse(apiRequest<{ status: "CANCELLED" }>(`${endpoint}/scheduled/${id}`, { method: "DELETE" }));
}
