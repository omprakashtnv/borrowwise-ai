export type ApplicantType = 'single' | 'couple';

export interface ScenarioInputs {
  applicantType: ApplicantType;
  dependants: number;
  netMonthlyIncome: number;
  grossAnnualIncome: number;
  monthlyRentalIncome: number;
  declaredMonthlyExpenses: number;
  existingMonthlyRepayments: number;
  existingLoanBalances: number;
  creditCardLimits: number;
  loanTermYears: number;
}

export interface BorrowingResult {
  lenderId: string;
  lenderName: string;
  expensesUsed: number;
  monthlySurplus: number;
  servicingLimit: number;
  dtiLimit: number;
  maximumBorrowing: number;
  limitApplied: 'servicing' | 'dti';
  monthlyRepayment: number;
}

export type NumericKey = Exclude<keyof ScenarioInputs, 'applicantType'>;
export type Draft = { applicantType: ApplicantType } & Record<NumericKey, string>;
export type SavedScenario = { id: string; name: string; createdAt: string; updatedAt: string };
export type FullScenario = SavedScenario & { inputs: ScenarioInputs; results: BorrowingResult[] };
export type Calculation = { inputs: ScenarioInputs; results: BorrowingResult[] };
