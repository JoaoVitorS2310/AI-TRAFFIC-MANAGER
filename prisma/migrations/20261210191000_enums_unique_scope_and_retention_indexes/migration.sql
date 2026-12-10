-- Enums de domínio: substituem colunas TEXT sem validação.
CREATE TYPE "Role" AS ENUM ('owner', 'admin', 'member', 'viewer');
CREATE TYPE "InvitationStatus" AS ENUM ('pending', 'accepted', 'canceled', 'rejected');
CREATE TYPE "PlanCode" AS ENUM ('BASIC', 'PRO', 'PREMIUM');
CREATE TYPE "TrafficProfile" AS ENUM ('manager', 'beginner');

-- Normaliza dados legados antes de converter (valores desconhecidos caem no padrão seguro).
UPDATE "Member" SET "role" = lower("role") WHERE "role" IS NOT NULL;
UPDATE "Member" SET "role" = 'member' WHERE "role" NOT IN ('owner', 'admin', 'member', 'viewer');
ALTER TABLE "Member" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "Member" ALTER COLUMN "role" TYPE "Role" USING "role"::"Role";
ALTER TABLE "Member" ALTER COLUMN "role" SET DEFAULT 'member';

UPDATE "Invitation" SET "status" = lower("status") WHERE "status" IS NOT NULL;
UPDATE "Invitation" SET "status" = 'pending' WHERE "status" NOT IN ('pending', 'accepted', 'canceled', 'rejected');
ALTER TABLE "Invitation" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Invitation" ALTER COLUMN "status" TYPE "InvitationStatus" USING "status"::"InvitationStatus";
ALTER TABLE "Invitation" ALTER COLUMN "status" SET DEFAULT 'pending';

UPDATE "Subscription" SET "planCode" = upper("planCode") WHERE "planCode" IS NOT NULL;
UPDATE "Subscription" SET "planCode" = 'BASIC' WHERE "planCode" NOT IN ('BASIC', 'PRO', 'PREMIUM');
ALTER TABLE "Subscription" ALTER COLUMN "planCode" DROP DEFAULT;
ALTER TABLE "Subscription" ALTER COLUMN "planCode" TYPE "PlanCode" USING "planCode"::"PlanCode";
ALTER TABLE "Subscription" ALTER COLUMN "planCode" SET DEFAULT 'BASIC';

UPDATE "CompanyProfile" SET "trafficProfile" = lower("trafficProfile") WHERE "trafficProfile" IS NOT NULL;
UPDATE "CompanyProfile" SET "trafficProfile" = 'manager' WHERE "trafficProfile" NOT IN ('manager', 'beginner');
ALTER TABLE "CompanyProfile" ALTER COLUMN "trafficProfile" DROP DEFAULT;
ALTER TABLE "CompanyProfile" ALTER COLUMN "trafficProfile" TYPE "TrafficProfile" USING "trafficProfile"::"TrafficProfile";
ALTER TABLE "CompanyProfile" ALTER COLUMN "trafficProfile" SET DEFAULT 'manager';

-- Relatórios: unique com sentinela para adAccountId nulo (NULL não colide com NULL no Postgres).
ALTER TABLE "Report" ADD COLUMN "adAccountScopeKey" TEXT NOT NULL DEFAULT '';
UPDATE "Report" SET "adAccountScopeKey" = COALESCE("adAccountId", '');

-- Remove duplicatas históricas (a antiga unique ignorava linhas com adAccountId nulo).
DELETE FROM "Report" a USING "Report" b
WHERE a."id" <> b."id"
  AND a."organizationId" = b."organizationId"
  AND a."adAccountScopeKey" = b."adAccountScopeKey"
  AND a."type" = b."type"
  AND a."periodStart" = b."periodStart"
  AND a."periodEnd" = b."periodEnd"
  AND (a."createdAt" < b."createdAt" OR (a."createdAt" = b."createdAt" AND a."id" < b."id"));

DROP INDEX IF EXISTS "Report_organizationId_adAccountId_type_periodStart_periodEn_key";
CREATE UNIQUE INDEX "Report_org_scope_type_period_key" ON "Report"("organizationId", "adAccountScopeKey", "type", "periodStart", "periodEnd");
CREATE INDEX "Report_organizationId_type_periodEnd_idx" ON "Report"("organizationId", "type", "periodEnd");

-- Meta: no máximo uma conexão ACTIVE por organização (índice único parcial).
UPDATE "MetaConnection"
SET "status" = 'REVOKED',
    "lastError" = 'Conexão revogada: existia mais de uma conexão ativa na organização'
WHERE "id" IN (
  SELECT "id" FROM (
    SELECT "id", row_number() OVER (
      PARTITION BY "organizationId" ORDER BY "connectedAt" DESC, "id" DESC
    ) AS rn
    FROM "MetaConnection"
    WHERE "status" = 'ACTIVE'
  ) ranked WHERE rn > 1
);
CREATE UNIQUE INDEX "MetaConnection_one_active_per_org_idx" ON "MetaConnection"("organizationId") WHERE "status" = 'ACTIVE';
CREATE INDEX "MetaConnection_organizationId_status_idx" ON "MetaConnection"("organizationId", "status");

-- Índices compostos para as consultas reais de métricas por organização, origem e período.
CREATE INDEX "MetricDaily_organizationId_source_date_idx" ON "MetricDaily"("organizationId", "source", "date");
CREATE INDEX "MetricDaily_organizationId_source_campaignId_date_idx" ON "MetricDaily"("organizationId", "source", "campaignId", "date");
CREATE INDEX "MetricDaily_organizationId_source_adAccountId_date_idx" ON "MetricDaily"("organizationId", "source", "adAccountId", "date");
CREATE INDEX "GeoMetricDaily_organizationId_source_date_idx" ON "GeoMetricDaily"("organizationId", "source", "date");
CREATE INDEX "ChatMessage_organizationId_createdAt_idx" ON "ChatMessage"("organizationId", "createdAt");
