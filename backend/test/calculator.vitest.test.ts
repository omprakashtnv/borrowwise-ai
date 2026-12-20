import { describe, expect, it } from 'vitest';
import { calculateBorrowing } from '../src/calculator/calculator';
import { initialLenderRules } from '../src/calculator/lender-rules';

const cases = [
  {
    name: 'single, no dependants',
    input: { applicantType: 'single' as const, dependants: 0, netMonthlyIncome: 7500,
      grossAnnualIncome: 130000, monthlyRentalIncome: 0, declaredMonthlyExpenses: 2200,
      existingMonthlyRepayments: 0, existingLoanBalances: 0, creditCardLimits: 10000,
      loanTermYears: 30 },
    expected: [[579000, 'servicing', 3504.97], [554000, 'servicing', 3282.43], [607000, 'servicing', 3753.21]],
  },
  {
    name: 'couple, two dependants',
    input: { applicantType: 'couple' as const, dependants: 2, netMonthlyIncome: 12800,
      grossAnnualIncome: 160000, monthlyRentalIncome: 2400, declaredMonthlyExpenses: 4500,
      existingMonthlyRepayments: 650, existingLoanBalances: 25000, creditCardLimits: 15000,
      loanTermYears: 30 },
    expected: [[935000, 'dti', 5660.01], [926000, 'servicing', 5486.52], [935000, 'dti', 5781.30]],
  },
  {
    name: 'tight budget',
    input: { applicantType: 'single' as const, dependants: 1, netMonthlyIncome: 4000,
      grossAnnualIncome: 65000, monthlyRentalIncome: 0, declaredMonthlyExpenses: 3000,
      existingMonthlyRepayments: 600, existingLoanBalances: 20000, creditCardLimits: 5000,
      loanTermYears: 30 },
    expected: [[0, 'servicing', 0], [0, 'servicing', 0], [6000, 'servicing', 37.10]],
  },
];

describe('reference calculations from the assignment', () => {
  for (const scenario of cases) {
    for (const [index, lender] of initialLenderRules.entries()) {
      it(`${scenario.name} — ${lender.name}`, () => {
        const result = calculateBorrowing(scenario.input, lender);
        const [amount, limit, repayment] = scenario.expected[index];
        expect(result.maximumBorrowing).toBe(amount);
        expect(result.limitApplied).toBe(limit);
        expect(result.monthlyRepayment).toBe(repayment);
      });
    }
  }
});

describe('edge cases', () => {
  it('rejects negative values and fractional dependants', () => {
    expect(() => calculateBorrowing({ ...cases[0].input, creditCardLimits: -1 }, initialLenderRules[0])).toThrow();
    expect(() => calculateBorrowing({ ...cases[0].input, dependants: 1.5 }, initialLenderRules[0])).toThrow();
    expect(() => calculateBorrowing({ ...cases[0].input, grossAnnualIncome: 1e100 }, initialLenderRules[0])).toThrow();
  });
  it('returns zero when there is no surplus', () => {
    const result = calculateBorrowing({ ...cases[0].input, netMonthlyIncome: 0 }, initialLenderRules[0]);
    expect(result.maximumBorrowing).toBe(0);
    expect(result.monthlyRepayment).toBe(0);
  });
  it('handles a zero interest rate', () => {
    const lender = { ...initialLenderRules[0], annualInterestRatePercent: 0, assessmentBufferPercent: 0 };
    const result = calculateBorrowing(cases[0].input, lender);
    expect(Number.isFinite(result.monthlyRepayment)).toBe(true);
  });
});
