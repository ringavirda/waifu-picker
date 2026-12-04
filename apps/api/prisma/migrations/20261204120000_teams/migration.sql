-- AlterEnum
ALTER TYPE "TargetType" ADD VALUE 'team';

-- Existing options become agent targets; rows, ids and votes stay.
ALTER TABLE "PollOption" RENAME COLUMN "agentId" TO "targetId";
ALTER TABLE "PollOption" ADD COLUMN "targetType" "TargetType" NOT NULL DEFAULT 'agent';
ALTER TABLE "PollOption" ALTER COLUMN "targetType" DROP DEFAULT;
DROP INDEX "PollOption_pollId_agentId_key";
CREATE UNIQUE INDEX "PollOption_pollId_targetType_targetId_key" ON "PollOption"("pollId", "targetType", "targetId");

-- CreateTable
CREATE TABLE "Team" (
    "id" CHAR(8) NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "note" VARCHAR(280),
    "authorId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "score" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Team_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamMember" (
    "id" UUID NOT NULL,
    "teamId" CHAR(8) NOT NULL,
    "agentId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "TeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamVote" (
    "id" UUID NOT NULL,
    "teamId" CHAR(8) NOT NULL,
    "voterKey" TEXT NOT NULL,
    "value" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeamVote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Team_score_createdAt_idx" ON "Team"("score" DESC, "createdAt" DESC);
CREATE UNIQUE INDEX "TeamMember_teamId_agentId_key" ON "TeamMember"("teamId", "agentId");
CREATE UNIQUE INDEX "TeamVote_teamId_voterKey_key" ON "TeamVote"("teamId", "voterKey");

-- AddForeignKey
ALTER TABLE "Team" ADD CONSTRAINT "Team_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamVote" ADD CONSTRAINT "TeamVote_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
