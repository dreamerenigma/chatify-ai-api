-- CreateEnum
CREATE TYPE "PlantCareActionType" AS ENUM ('WATERING', 'FERTILIZING', 'REPOTTING', 'PRUNING', 'TREATMENT', 'INSPECTION', 'OTHER');

-- CreateEnum
CREATE TYPE "PlantHealthStatus" AS ENUM ('HEALTHY', 'NEEDS_ATTENTION', 'CRITICAL', 'UNKNOWN');

-- CreateTable
CREATE TABLE "plants" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "species" VARCHAR(150),
    "description" TEXT,
    "location" VARCHAR(255),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "plants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "observations" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "plantId" UUID,
    "type" VARCHAR(50) NOT NULL,
    "source" VARCHAR(50) NOT NULL,
    "summary" TEXT,
    "analysis" JSONB,
    "healthStatus" "PlantHealthStatus" NOT NULL DEFAULT 'UNKNOWN',
    "imageUrl" TEXT,
    "imageMimeType" VARCHAR(100),
    "imageSize" INTEGER,
    "capturedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "observations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plant_care_logs" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "plantId" UUID NOT NULL,
    "type" "PlantCareActionType" NOT NULL,
    "description" TEXT,
    "performedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "plant_care_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "plants_userId_createdAt_idx" ON "plants"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "plants_userId_deletedAt_idx" ON "plants"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "observations_userId_createdAt_idx" ON "observations"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "observations_plantId_createdAt_idx" ON "observations"("plantId", "createdAt");

-- CreateIndex
CREATE INDEX "observations_userId_healthStatus_idx" ON "observations"("userId", "healthStatus");

-- CreateIndex
CREATE INDEX "plant_care_logs_userId_performedAt_idx" ON "plant_care_logs"("userId", "performedAt");

-- CreateIndex
CREATE INDEX "plant_care_logs_plantId_performedAt_idx" ON "plant_care_logs"("plantId", "performedAt");

-- AddForeignKey
ALTER TABLE "plants" ADD CONSTRAINT "plants_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "observations" ADD CONSTRAINT "observations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "observations" ADD CONSTRAINT "observations_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "plants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plant_care_logs" ADD CONSTRAINT "plant_care_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plant_care_logs" ADD CONSTRAINT "plant_care_logs_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "plants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
