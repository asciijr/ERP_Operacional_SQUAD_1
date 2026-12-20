/*
  Warnings:

  - The `technical_feasibility` column on the `diagnoses` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "TechnicalFeasibility" AS ENUM ('VIABLE', 'NOT_VIABLE', 'NEEDS_INVESTIGATION');

-- AlterTable
ALTER TABLE "diagnoses" ADD COLUMN     "attempted_solutions" TEXT,
ADD COLUMN     "commercial_confirmed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "estimated_budget" DECIMAL(12,2),
ADD COLUMN     "feasibility_justification" TEXT,
ADD COLUMN     "investment_ceiling" DECIMAL(12,2),
ADD COLUMN     "urgency" TEXT,
DROP COLUMN "technical_feasibility",
ADD COLUMN     "technical_feasibility" "TechnicalFeasibility";
