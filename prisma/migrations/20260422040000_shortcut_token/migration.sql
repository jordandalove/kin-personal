-- AlterTable
ALTER TABLE "User" ADD COLUMN     "shortcutToken" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_shortcutToken_key" ON "User"("shortcutToken");
