import { apiRequest, requireResponse } from "../../../shared/api/api";
import { dialogPath } from "../../../shared/api/endpoints";

export type GenerationRequest = { clientId: string; photoIds: string[] };
type GenerationReply =
    { status: "pending" } | { status: "completed"; messageId: string };

export function requestPostGeneration(
    dialogId: string,
    body: GenerationRequest,
    signal: AbortSignal,
): Promise<GenerationReply> {
    return requireResponse(
        apiRequest<GenerationReply>(`${dialogPath(dialogId)}/post-generation`, {
            method: "POST",
            body,
            signal,
        }),
    );
}
