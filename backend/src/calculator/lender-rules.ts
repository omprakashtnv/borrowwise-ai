import type { LenderRules } from './calculator';

// Initial rows for the database seed. The calculator accepts rules as data.
export const initialLenderRules: LenderRules[] = [
  { id: 'a', name: 'Lender A', annualInterestRatePercent: 6.09, assessmentBufferPercent: 3,
    rentalIncomeShare: 0.8, monthlyCardCommitmentShare: 0.03,
    minimumSingleExpenses: 2500, minimumCoupleExpenses: 3700,
    minimumPerDependant: 900, maximumDti: 6 },
  { id: 'b', name: 'Lender B', annualInterestRatePercent: 5.89, assessmentBufferPercent: 3,
    rentalIncomeShare: 0.75, monthlyCardCommitmentShare: 0.038,
    minimumSingleExpenses: 2700, minimumCoupleExpenses: 4000,
    minimumPerDependant: 1000, maximumDti: 7 },
  { id: 'c', name: 'Lender C', annualInterestRatePercent: 6.29, assessmentBufferPercent: 2.5,
    rentalIncomeShare: 0.85, monthlyCardCommitmentShare: 0.03,
    minimumSingleExpenses: 2400, minimumCoupleExpenses: 3500,
    minimumPerDependant: 800, maximumDti: 6 },
];
