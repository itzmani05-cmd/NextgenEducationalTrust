-- AlterTable
ALTER TABLE "test_series_registrations" ADD COLUMN "status" "DonationStatus" NOT NULL DEFAULT 'pending',
ADD COLUMN "verifiedByEmail" TEXT,
ADD COLUMN "verifiedAt" TIMESTAMP(3),
ADD COLUMN "rejectionReason" TEXT;
