import type { WorkType } from "../../entities/chat";

/** Подписи типов работы: используются в списке, заголовке и форме. */
export const WORK_TYPE_LABELS: Record<WorkType, string> = {
    POST: "Пост",
    STORIES: "Сторис",
    REELS: "Рилс",
};

export const WORK_TYPE_OPTIONS: Array<{ value: WorkType; label: string }> = [
    { value: "POST", label: "Пост" },
    { value: "STORIES", label: "Сторис" },
    { value: "REELS", label: "Рилс" },
];

const dateTimeFormatter = new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
});

/** Время последней активности; нечитаемую дату не показываем. */
export function formatDateTime(value: string): string {
    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? "" : dateTimeFormatter.format(date);
}

/** Размер файла для подписи: мегабайты с одним знаком после запятой. */
export function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} Б`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;

    return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}
