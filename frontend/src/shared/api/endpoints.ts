export const AUTH_REGISTER = "/auth/register";
export const AUTH_LOGIN = "/auth/login";
export const AUTH_ME = "/auth/me";
export const AUTH_LOGOUT = "/auth/logout";
export const PROFILE = "/me/profile";

export const DIALOGS = "/me/dialogs";

/** Один диалог: изменение и удаление. */
export const dialogPath = (dialogId: string) =>
    `${DIALOGS}/${encodeURIComponent(dialogId)}`;

/** История сообщений диалога: `id` приходит из ответа сервера. */
export const dialogMessages = (dialogId: string) =>
    `${dialogPath(dialogId)}/messages`;

/** Защищённая выдача файла вложения. */
export const attachmentPath = (attachmentId: string) =>
    `/me/attachments/${encodeURIComponent(attachmentId)}`;
