-- AlterTable
-- Existing registrations were all "new student" registrations at Rs 1000.
ALTER TABLE "test_series_registrations" ADD COLUMN "batchType" TEXT NOT NULL DEFAULT 'new',
ADD COLUMN "amount" INTEGER NOT NULL DEFAULT 1000;
