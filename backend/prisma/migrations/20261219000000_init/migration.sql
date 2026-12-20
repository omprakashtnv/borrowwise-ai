CREATE TABLE "Lender" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "annualInterestRatePercent" DOUBLE PRECISION NOT NULL,
  "assessmentBufferPercent" DOUBLE PRECISION NOT NULL,
  "rentalIncomeShare" DOUBLE PRECISION NOT NULL,
  "monthlyCardCommitmentShare" DOUBLE PRECISION NOT NULL,
  "minimumSingleExpenses" DOUBLE PRECISION NOT NULL,
  "minimumCoupleExpenses" DOUBLE PRECISION NOT NULL,
  "minimumPerDependant" DOUBLE PRECISION NOT NULL,
  "maximumDti" DOUBLE PRECISION NOT NULL,
  CONSTRAINT "Lender_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Scenario" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "inputs" JSONB NOT NULL,
  "results" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Scenario_pkey" PRIMARY KEY ("id")
);
