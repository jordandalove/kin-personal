-- AlterTable
ALTER TABLE "User" ADD COLUMN     "weeklySummaryEnabled" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Household" ADD COLUMN     "timezone" TEXT NOT NULL DEFAULT 'America/Los_Angeles',
                       ADD COLUMN     "lastWeeklySummaryAt" TIMESTAMP(3);
