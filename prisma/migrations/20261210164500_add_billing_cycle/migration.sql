ALTER TABLE "Subscription" ADD COLUMN "billingCycle" TEXT NOT NULL DEFAULT 'MONTHLY';
ALTER TABLE "Subscription" ADD COLUMN "commitmentEnd" TIMESTAMP(3);
