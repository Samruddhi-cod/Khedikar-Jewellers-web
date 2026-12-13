-- AlterTable
ALTER TABLE "ShopSettings" ADD COLUMN     "hallmarkCharge" DECIMAL(10,2) NOT NULL DEFAULT 75,
ADD COLUMN     "hallmarkGstPercent" DECIMAL(5,2) NOT NULL DEFAULT 18;
