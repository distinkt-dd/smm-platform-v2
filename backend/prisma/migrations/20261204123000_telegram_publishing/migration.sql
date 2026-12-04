CREATE TABLE "telegram_connections" (
    "user_id" TEXT PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
    "chat_id" TEXT NOT NULL,
    "telegram_user_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL
);

CREATE TABLE "telegram_attempts" (
    "user_id" TEXT PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
    "id" SERIAL NOT NULL UNIQUE,
    "code_hash" TEXT NOT NULL UNIQUE,
    "telegram_user_id" TEXT,
    "chat_id" TEXT,
    "title" TEXT,
    "kind" TEXT,
    "error" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL
);

CREATE TABLE "telegram_publications" (
    "id" TEXT PRIMARY KEY,
    "user_id" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "chat_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "message_id" TEXT
);
CREATE INDEX "telegram_publications_user_id_idx" ON "telegram_publications"("user_id");
