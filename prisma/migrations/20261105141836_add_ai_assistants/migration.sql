-- CreateTable
CREATE TABLE "ai_assistants" (
    "id" VARCHAR(100) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT NOT NULL,
    "shortDescription" VARCHAR(255),
    "avatar" TEXT,
    "type" TEXT NOT NULL DEFAULT 'GENERAL',
    "category" TEXT,
    "welcomeMessage" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isPremium" BOOLEAN NOT NULL DEFAULT false,
    "modelId" VARCHAR(100) NOT NULL,
    "capabilities" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ai_assistants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ai_assistants_isEnabled_sortOrder_idx" ON "ai_assistants"("isEnabled", "sortOrder");
