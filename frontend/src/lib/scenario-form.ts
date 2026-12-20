import type { Draft, NumericKey, ScenarioInputs } from '../types/borrowing';

export const initialDraft: Draft = {
  applicantType: 'couple', dependants: '2', netMonthlyIncome: '12800',
  grossAnnualIncome: '160000', monthlyRentalIncome: '2400',
  declaredMonthlyExpenses: '4500', existingMonthlyRepayments: '650',
  existingLoanBalances: '25000', creditCardLimits: '15000', loanTermYears: '30',
};

export const inputGroups: { title: string; description: string; fields: { key: NumericKey; label: string; suffix: string; step?: string }[] }[] = [
  { title: 'Household', description: 'Who is applying for the loan?', fields: [
    { key: 'dependants', label: 'Number of dependants', suffix: 'people', step: '1' },
  ] },
  { title: 'Income', description: 'Include all applicants in these totals.', fields: [
    { key: 'netMonthlyIncome', label: 'Net income', suffix: '$ / month' },
    { key: 'grossAnnualIncome', label: 'Gross income', suffix: '$ / year' },
    { key: 'monthlyRentalIncome', label: 'Rental income', suffix: '$ / month' },
  ] },
  { title: 'Commitments', description: 'Monthly spending and existing debt.', fields: [
    { key: 'declaredMonthlyExpenses', label: 'Living expenses', suffix: '$ / month' },
    { key: 'existingMonthlyRepayments', label: 'Existing loan repayments', suffix: '$ / month' },
    { key: 'existingLoanBalances', label: 'Existing loan balances', suffix: '$ total' },
    { key: 'creditCardLimits', label: 'Credit card limits', suffix: '$ total' },
  ] },
  { title: 'Loan', description: 'Term used to assess repayments.', fields: [
    { key: 'loanTermYears', label: 'Loan term', suffix: 'years', step: '1' },
  ] },
];

export function fromInputs(input: ScenarioInputs): Draft {
  const draft = { applicantType: input.applicantType } as Draft;
  for (const group of inputGroups) for (const field of group.fields) draft[field.key] = String(input[field.key]);
  return draft;
}

export function parseDraft(draft: Draft): { value?: ScenarioInputs; errors: Partial<Record<keyof ScenarioInputs, string>> } {
  const errors: Partial<Record<keyof ScenarioInputs, string>> = {};
  const value = { applicantType: draft.applicantType } as ScenarioInputs;
  for (const group of inputGroups) for (const field of group.fields) {
    const raw = draft[field.key].trim();
    const number = Number(raw);
    if (!raw || !Number.isFinite(number) || number < 0) errors[field.key] = 'Enter a number of 0 or more.';
    else if (field.key === 'dependants' && number > 20) errors[field.key] = 'Enter 20 or fewer dependants.';
    else if (field.key === 'loanTermYears' && number > 50) errors[field.key] = 'Enter 50 years or less.';
    else if (field.key !== 'dependants' && field.key !== 'loanTermYears' && number > 1_000_000_000) errors[field.key] = 'Enter $1 billion or less.';
    else if ((field.key === 'dependants' || field.key === 'loanTermYears') && !Number.isSafeInteger(number)) errors[field.key] = 'Enter a whole number.';
    else if (field.key === 'loanTermYears' && number === 0) errors[field.key] = 'Enter at least 1 year.';
    (value as unknown as Record<string, number>)[field.key] = number;
  }
  return { value: Object.keys(errors).length ? undefined : value, errors };
}
