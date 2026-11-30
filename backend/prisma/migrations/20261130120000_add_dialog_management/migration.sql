-- CreateEnum
CREATE TYPE "WorkType" AS ENUM ('POST', 'STORIES', 'REELS');

-- CreateEnum
CREATE TYPE "AttachmentKind" AS ENUM ('PHOTO', 'FILE');

-- AlterTable
ALTER TABLE "dialogs" ADD COLUMN "description" TEXT,
ADD COLUMN "work_type" "WorkType" NOT NULL DEFAULT 'POST';

-- DropIndex
DROP INDEX "dialogs_user_id_client_id_key";

-- AlterTable
ALTER TABLE "dialogs" DROP COLUMN "client_id";

-- CreateTable
CREATE TABLE "attachments" (
    "id" TEXT NOT NULL,
    "message_id" TEXT NOT NULL,
    "kind" "AttachmentKind" NOT NULL,
    "file_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "storage_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "attachments_storage_key_key" ON "attachments"("storage_key");

-- CreateIndex
CREATE INDEX "attachments_message_id_idx" ON "attachments"("message_id");

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
