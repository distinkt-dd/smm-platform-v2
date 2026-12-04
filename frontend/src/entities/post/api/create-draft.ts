import { apiRequest, requireResponse } from "../../../shared/api/api";

type SavedPost = { id: string; text: string };

export function createPostDraft(
    clientId: string,
    text: string,
): Promise<SavedPost> {
    return requireResponse(
        apiRequest<SavedPost>("/me/posts", {
            method: "POST",
            body: { clientId, text },
        }),
    );
}
