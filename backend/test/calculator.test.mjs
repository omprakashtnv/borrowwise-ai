import test from 'node:test';
import assert from 'node:assert/strict';
import calculator from '../dist/src/calculator/calculator.js';
import lenderRules from '../dist/src/calculator/lender-rules.js';

const { calculateBorrowing } = calculator;
const { initialLenderRules } = lenderRules;

const cases = [
  {
    input: { applicantType: 'single', dependants: 0, netMonthlyIncome: 7500,
      grossAnnualIncome: 130000, monthlyRentalIncome: 0, declaredMonthlyExpenses: 2200,
      existingMonthlyRepayments: 0, existingLoanBalances: 0, creditCardLimits: 10000,
      loanTermYears: 30 },
    expected: [[579000, 'servicing', 3504.97], [554000, 'servicing', 3282.43], [607000, 'servicing', 3753.21]],
  },
  {
    input: { applicantType: 'couple', dependants: 2, netMonthlyIncome: 12800,
      grossAnnualIncome: 160000, monthlyRentalIncome: 2400, declaredMonthlyExpenses: 4500,
      existingMonthlyRepayments: 650, existingLoanBalances: 25000, creditCardLimits: 15000,
      loanTermYears: 30 },
    expected: [[935000, 'dti', 5660.01], [926000, 'servicing', 5486.52], [935000, 'dti', 5781.30]],
  },
  {
    input: { applicantType: 'single', dependants: 1, netMonthlyIncome: 4000,
      grossAnnualIncome: 65000, monthlyRentalIncome: 0, declaredMonthlyExpenses: 3000,
      existingMonthlyRepayments: 600, existingLoanBalances: 20000, creditCardLimits: 5000,
      loanTermYears: 30 },
    expected: [[0, 'servicing', 0], [0, 'servicing', 0], [6000, 'servicing', 37.10]],
  },
];

for (const [caseIndex, scenario] of cases.entries()) {
  for (const [lenderIndex, lender] of initialLenderRules.entries()) {
    test(`reference case ${caseIndex + 1}, ${lender.name}`, () => {
      const result = calculateBorrowing(scenario.input, lender);
      const [amount, limit, repayment] = scenario.expected[lenderIndex];
      assert.equal(result.maximumBorrowing, amount);
      assert.equal(result.limitApplied, limit);
      assert.equal(result.monthlyRepayment, repayment);
    });
  }
}

test('rejects invalid inputs', () => {
  assert.throws(() => calculateBorrowing({ ...cases[0].input, dependants: 1.5 }, initialLenderRules[0]));
  assert.throws(() => calculateBorrowing({ ...cases[0].input, creditCardLimits: -1 }, initialLenderRules[0]));
  assert.throws(() => calculateBorrowing({ ...cases[0].input, loanTermYears: 0 }, initialLenderRules[0]));
  assert.throws(() => calculateBorrowing({ ...cases[0].input, grossAnnualIncome: 1e100 }, initialLenderRules[0]));
});

test('handles zero interest and zero surplus', () => {
  const lender = { ...initialLenderRules[0], annualInterestRatePercent: 0, assessmentBufferPercent: 0 };
  const result = calculateBorrowing({ ...cases[0].input, netMonthlyIncome: 0 }, lender);
  assert.equal(result.maximumBorrowing, 0);
  assert.equal(result.monthlyRepayment, 0);
});
