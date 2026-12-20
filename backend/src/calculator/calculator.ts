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

export interface LenderRules {
  id: string;
  name: string;
  annualInterestRatePercent: number;
  assessmentBufferPercent: number;
  rentalIncomeShare: number;
  monthlyCardCommitmentShare: number;
  minimumSingleExpenses: number;
  minimumCoupleExpenses: number;
  minimumPerDependant: number;
  maximumDti: number;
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

export const MAX_INPUT_AMOUNT = 1_000_000_000;

function assertNonNegative(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) throw new RangeError(`${name} must be a non-negative finite number`);
}

export function validateInputs(input: ScenarioInputs): void {
  if (input.applicantType !== 'single' && input.applicantType !== 'couple') {
    throw new RangeError('applicantType must be single or couple');
  }
  if (!Number.isSafeInteger(input.dependants) || input.dependants < 0 || input.dependants > 20) {
    throw new RangeError('dependants must be a whole number from 0 to 20');
  }
  for (const key of [
    'netMonthlyIncome', 'grossAnnualIncome', 'monthlyRentalIncome',
    'declaredMonthlyExpenses', 'existingMonthlyRepayments',
    'existingLoanBalances', 'creditCardLimits',
  ] as const) {
    assertNonNegative(input[key], key);
    if (input[key] > MAX_INPUT_AMOUNT) throw new RangeError(`${key} must be at most 1,000,000,000`);
  }
  if (!Number.isSafeInteger(input.loanTermYears) || input.loanTermYears <= 0 || input.loanTermYears > 50) {
    throw new RangeError('loanTermYears must be a whole number from 1 to 50');
  }
}

export function validateLender(rules: LenderRules): void {
  if (!rules.id || !rules.name) throw new RangeError('Lender id and name are required');
  for (const key of [
    'annualInterestRatePercent', 'assessmentBufferPercent',
    'rentalIncomeShare', 'monthlyCardCommitmentShare',
    'minimumSingleExpenses', 'minimumCoupleExpenses',
    'minimumPerDependant', 'maximumDti',
  ] as const) assertNonNegative(rules[key], key);
  if (rules.rentalIncomeShare > 1 || rules.monthlyCardCommitmentShare > 1) {
    throw new RangeError('Lender shares must be between 0 and 1');
  }
}

export function monthlyRepayment(principal: number, annualRatePercent: number, termYears: number): number {
  if (principal <= 0) return 0;
  const months = termYears * 12;
  const monthlyRate = annualRatePercent / 100 / 12;
  if (monthlyRate === 0) return principal / months;
  return principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months));
}

export function calculateBorrowing(input: ScenarioInputs, rules: LenderRules): BorrowingResult {
  validateInputs(input);
  validateLender(rules);
  const minimumBase = input.applicantType === 'single'
    ? rules.minimumSingleExpenses : rules.minimumCoupleExpenses;
  const expensesUsed = Math.max(
    input.declaredMonthlyExpenses,
    minimumBase + rules.minimumPerDependant * input.dependants,
  );
  const monthlySurplus = input.netMonthlyIncome
    + input.monthlyRentalIncome * rules.rentalIncomeShare
    - expensesUsed
    - input.existingMonthlyRepayments
    - input.creditCardLimits * rules.monthlyCardCommitmentShare;
  const assessmentRate = rules.annualInterestRatePercent + rules.assessmentBufferPercent;
  const repaymentForOneDollar = monthlyRepayment(1, assessmentRate, input.loanTermYears);
  const servicingLimit = monthlySurplus <= 0 ? 0 : monthlySurplus / repaymentForOneDollar;
  const dtiLimit = Math.max(0, input.grossAnnualIncome * rules.maximumDti - input.existingLoanBalances);
  const limitApplied = servicingLimit <= dtiLimit ? 'servicing' : 'dti';
  const maximumBorrowing = Math.floor(Math.min(servicingLimit, dtiLimit) / 1000) * 1000;
  const repayment = monthlyRepayment(maximumBorrowing, rules.annualInterestRatePercent, input.loanTermYears);
  return {
    lenderId: rules.id,
    lenderName: rules.name,
    expensesUsed,
    monthlySurplus,
    servicingLimit,
    dtiLimit,
    maximumBorrowing,
    limitApplied,
    monthlyRepayment: Math.round((repayment + Number.EPSILON) * 100) / 100,
  };
}
