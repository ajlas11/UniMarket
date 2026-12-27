BEGIN;

-- CreateEnum
CREATE TYPE "TutoringMode" AS ENUM ('ONLINE', 'IN_PERSON', 'BOTH');

-- CreateEnum
CREATE TYPE "HelpRequestStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "InquiryStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');

-- CreateTable
CREATE TABLE "TutorProfile" (
    "userId" INTEGER NOT NULL,
    "bio" TEXT NOT NULL,
    "faculty" VARCHAR(120) NOT NULL,
    "studyYear" INTEGER,
    "languages" VARCHAR(120) NOT NULL DEFAULT '',
    "hourlyRateCents" INTEGER NOT NULL,
    "mode" "TutoringMode" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TutorProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "TutorSubject" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "tutorId" INTEGER NOT NULL,

    CONSTRAINT "TutorSubject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HelpRequest" (
    "id" UUID NOT NULL,
    "subject" VARCHAR(80) NOT NULL,
    "description" TEXT NOT NULL,
    "mode" "TutoringMode" NOT NULL,
    "budgetCents" INTEGER,
    "status" "HelpRequestStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "authorId" INTEGER NOT NULL,

    CONSTRAINT "HelpRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inquiry" (
    "id" UUID NOT NULL,
    "subject" VARCHAR(80) NOT NULL,
    "message" TEXT NOT NULL,
    "status" "InquiryStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),
    "senderId" INTEGER NOT NULL,
    "recipientId" INTEGER NOT NULL,
    "helpRequestId" UUID,

    CONSTRAINT "Inquiry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TutorProfile_active_createdAt_idx" ON "TutorProfile"("active", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "TutorSubject_tutorId_name_key" ON "TutorSubject"("tutorId", "name");

-- CreateIndex
CREATE INDEX "HelpRequest_authorId_idx" ON "HelpRequest"("authorId");

-- CreateIndex
CREATE INDEX "HelpRequest_status_createdAt_idx" ON "HelpRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Inquiry_senderId_createdAt_idx" ON "Inquiry"("senderId", "createdAt");

-- CreateIndex
CREATE INDEX "Inquiry_recipientId_createdAt_idx" ON "Inquiry"("recipientId", "createdAt");

-- CreateIndex
CREATE INDEX "Inquiry_helpRequestId_idx" ON "Inquiry"("helpRequestId");

-- AddForeignKey
ALTER TABLE "TutorProfile" ADD CONSTRAINT "TutorProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TutorSubject" ADD CONSTRAINT "TutorSubject_tutorId_fkey" FOREIGN KEY ("tutorId") REFERENCES "TutorProfile"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpRequest" ADD CONSTRAINT "HelpRequest_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inquiry" ADD CONSTRAINT "Inquiry_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inquiry" ADD CONSTRAINT "Inquiry_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inquiry" ADD CONSTRAINT "Inquiry_helpRequestId_fkey" FOREIGN KEY ("helpRequestId") REFERENCES "HelpRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Prevent invalid prices, study years and messages to oneself
ALTER TABLE "TutorProfile"
ADD CONSTRAINT "TutorProfile_hourlyRateCents_check" CHECK ("hourlyRateCents" >= 0),
ADD CONSTRAINT "TutorProfile_studyYear_check" CHECK ("studyYear" BETWEEN 1 AND 10);

ALTER TABLE "HelpRequest"
ADD CONSTRAINT "HelpRequest_budgetCents_check" CHECK ("budgetCents" >= 0);

ALTER TABLE "Inquiry"
ADD CONSTRAINT "Inquiry_participants_check" CHECK ("senderId" <> "recipientId");

COMMIT;
