ALTER TABLE "messages" ADD COLUMN "post_generation" JSONB;

CREATE TABLE "post_generation_attempts" (
    "dialog_id" TEXT NOT NULL,
    "client_id" TEXT NOT NULL,
    "context_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "failed" BOOLEAN NOT NULL DEFAULT false,
    "message_id" TEXT,

    CONSTRAINT "post_generation_attempts_pkey" PRIMARY KEY ("dialog_id", "client_id"),
    CONSTRAINT "post_generation_attempts_dialog_id_fkey" FOREIGN KEY ("dialog_id") REFERENCES "dialogs"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
