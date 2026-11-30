-- CreateEnum
CREATE TYPE "MessageRole" AS ENUM ('USER', 'ASSISTANT');

-- CreateTable
CREATE TABLE "dialogs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "client_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dialogs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" TEXT NOT NULL,
    "dialog_id" TEXT NOT NULL,
    "client_id" TEXT,
    "role" "MessageRole" NOT NULL DEFAULT 'USER',
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "dialogs_user_id_updated_at_idx" ON "dialogs"("user_id", "updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "dialogs_user_id_client_id_key" ON "dialogs"("user_id", "client_id");

-- CreateIndex
CREATE INDEX "messages_dialog_id_created_at_idx" ON "messages"("dialog_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "messages_dialog_id_client_id_key" ON "messages"("dialog_id", "client_id");

-- AddForeignKey
ALTER TABLE "dialogs" ADD CONSTRAINT "dialogs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_dialog_id_fkey" FOREIGN KEY ("dialog_id") REFERENCES "dialogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
