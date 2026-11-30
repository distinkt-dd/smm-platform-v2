-- CreateTable
CREATE TABLE "social_connections" (
    "user_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "vk_user_id" TEXT,
    "display_name" TEXT NOT NULL DEFAULT '',
    "credentials" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DISCONNECTED',
    "scopes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "expires_at" TIMESTAMP(3),
    "last_checked_at" TIMESTAMP(3),

    CONSTRAINT "social_connections_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "social_attempts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "session_hash" TEXT NOT NULL,
    "state_hash" TEXT NOT NULL,
    "browser_hash" TEXT NOT NULL,
    "verifier" TEXT NOT NULL,
    "expected_version" INTEGER NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used" BOOLEAN NOT NULL DEFAULT false,
    "candidate" TEXT,
    "vk_user_id" TEXT,
    "display_name" TEXT NOT NULL DEFAULT '',
    "scopes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "token_expires_at" TIMESTAMP(3),

    CONSTRAINT "social_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "social_attempts_state_hash_key" ON "social_attempts"("state_hash");

-- CreateIndex
CREATE INDEX "social_attempts_user_id_idx" ON "social_attempts"("user_id");

-- CreateIndex
CREATE INDEX "social_attempts_expires_at_idx" ON "social_attempts"("expires_at");

-- AddForeignKey
ALTER TABLE "social_connections" ADD CONSTRAINT "social_connections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social_attempts" ADD CONSTRAINT "social_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

