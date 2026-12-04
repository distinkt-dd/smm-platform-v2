CREATE TABLE "scheduled_publications" (
    "id" TEXT PRIMARY KEY,
    "user_id" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "chat_id" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "dialog_id" TEXT,
    "photo_ids" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "scheduled_at" TIMESTAMP(3) NOT NULL,
    "claimed_at" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED'
);

CREATE INDEX "scheduled_publications_user_id_scheduled_at_idx" ON "scheduled_publications"("user_id", "scheduled_at");
CREATE INDEX "scheduled_publications_status_scheduled_at_idx" ON "scheduled_publications"("status", "scheduled_at");
