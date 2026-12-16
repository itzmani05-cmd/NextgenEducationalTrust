-- CreateTable
CREATE TABLE "test_series_registrations" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "examName" TEXT NOT NULL,
    "dob" TEXT NOT NULL,
    "transactionRef" TEXT NOT NULL,
    "screenshotPath" TEXT NOT NULL,

    CONSTRAINT "test_series_registrations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "test_series_registrations_transactionRef_key" ON "test_series_registrations"("transactionRef");

-- Block direct access through Supabase's public API; only the server reads this table.
ALTER TABLE "test_series_registrations" ENABLE ROW LEVEL SECURITY;
