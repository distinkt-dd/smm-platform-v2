export const AUTH_REGISTER = "/auth/register";
export const AUTH_LOGIN = "/auth/login";
export const AUTH_ME = "/auth/me";
export const AUTH_LOGOUT = "/auth/logout";
export const PROFILE = "/me/profile";
export const DIALOGS = "/me/dialogs";

/** История сообщений диалога: путь собирается из `id`, полученного от сервера. */
export const dialogMessages = (dialogId: string) =>
    `${DIALOGS}/${encodeURIComponent(dialogId)}/messages`;
