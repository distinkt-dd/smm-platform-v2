export type JsonValue =
    | string
    | number
    | boolean
    | null
    | JsonValue[]
    | { [key: string]: JsonValue };

/** Тело запроса: JSON или форма с файлами (вложения сообщений). */
export type ApiRequestBody = JsonValue | FormData;

export type ApiRequestOptions = Omit<RequestInit, "body"> & {
    body?: ApiRequestBody;
    token?: string;
    protected?: boolean;
};

export class ApiHttpError extends Error {
    readonly status: number;
    readonly messages: string[];

    constructor(status: number, messages: string[]) {
        super(messages.join("\n") || `Ошибка API: ${status}`);
        this.name = "ApiHttpError";
        this.status = status;
        this.messages = messages;
    }
}

export class ApiNetworkError extends Error {
    constructor(cause: unknown) {
        super("Не удалось связаться с сервером", { cause });
        this.name = "ApiNetworkError";
    }
}

export async function requireResponse<T>(
    request: Promise<T | undefined>,
): Promise<T> {
    const response = await request;
    if (response === undefined) throw new Error("Сервер вернул пустой ответ");
    return response;
}

function getErrorMessages(body: unknown): string[] {
    if (typeof body !== "object" || body === null || !("message" in body))
        return [];

    const message = body.message;
    if (typeof message === "string") return [message];
    if (Array.isArray(message))
        return message.filter(
            (item): item is string => typeof item === "string",
        );
    return [];
}

let sessionVersion = 0;
let onSessionExpired: (() => void) | undefined;

// Requests from an older session cannot invalidate a newer login.
export function advanceSessionVersion(): void {
    sessionVersion += 1;
}
export function setSessionExpiredHandler(handler: () => void): void {
    advanceSessionVersion();
    onSessionExpired = handler;
}

/** Адрес backend с обязательным `VITE_API_URL`; путь всегда относительный. */
export function apiUrl(path: string): string {
    const baseUrl = import.meta.env.VITE_API_URL;
    if (!baseUrl) throw new Error("Не задан VITE_API_URL");

    return `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

export async function apiRequest<T>(
    path: string,
    options: ApiRequestOptions = {},
): Promise<T | undefined> {
    const {
        body,
        token,
        protected: isProtected = true,
        headers: inputHeaders,
        ...requestOptions
    } = options;
    const requestSessionVersion = sessionVersion;
    const headers = new Headers(inputHeaders);
    // Форму с файлами отправляем как есть: `Content-Type` с границей
    // выставляет браузер, вручную задавать его нельзя.
    const isFormData = body instanceof FormData;
    if (body !== undefined && !isFormData && !headers.has("Content-Type"))
        headers.set("Content-Type", "application/json");
    if (
        !["GET", "HEAD", "OPTIONS"].includes(
            (requestOptions.method ?? "GET").toUpperCase(),
        )
    )
        headers.set("X-CSRF-Protection", "1");
    if (token !== undefined) headers.set("Authorization", `Bearer ${token}`);

    let response: Response;
    try {
        response = await fetch(apiUrl(path), {
            ...requestOptions,
            credentials: "include",
            headers,
            body:
                body === undefined
                    ? undefined
                    : isFormData
                      ? body
                      : JSON.stringify(body),
        });
    } catch (error) {
        if (requestOptions.signal?.aborted) throw error;
        throw new ApiNetworkError(error);
    }

    const text = await response.text();
    if (!response.ok) {
        let errorBody: unknown;
        try {
            errorBody = JSON.parse(text);
        } catch {
            errorBody = undefined;
        }
        if (
            response.status === 401 &&
            isProtected &&
            requestSessionVersion === sessionVersion &&
            onSessionExpired
        ) {
            advanceSessionVersion();
            onSessionExpired();
        }
        throw new ApiHttpError(response.status, getErrorMessages(errorBody));
    }

    return text.trim() ? (JSON.parse(text) as T) : undefined;
}
