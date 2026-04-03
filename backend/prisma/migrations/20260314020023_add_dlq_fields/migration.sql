-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "dlq_reason" TEXT,
ADD COLUMN     "in_dlq" BOOLEAN NOT NULL DEFAULT false;
