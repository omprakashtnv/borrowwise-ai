const apiUrl = process.env.SMOKE_API_URL || 'http://localhost:4000/api';
const webUrl = process.env.SMOKE_WEB_URL || 'http://localhost:3000';

async function request(path, options) {
  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    signal: AbortSignal.timeout(15000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status} — ${JSON.stringify(data)}`);
  return data;
}

function equal(actual, expected, label) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

const cases = [
  {
    inputs: { applicantType: 'single', dependants: 0, netMonthlyIncome: 7500,
      grossAnnualIncome: 130000, monthlyRentalIncome: 0, declaredMonthlyExpenses: 2200,
      existingMonthlyRepayments: 0, existingLoanBalances: 0, creditCardLimits: 10000, loanTermYears: 30 },
    expected: [[579000, 'servicing', 3504.97], [554000, 'servicing', 3282.43], [607000, 'servicing', 3753.21]],
  },
  {
    inputs: { applicantType: 'couple', dependants: 2, netMonthlyIncome: 12800,
      grossAnnualIncome: 160000, monthlyRentalIncome: 2400, declaredMonthlyExpenses: 4500,
      existingMonthlyRepayments: 650, existingLoanBalances: 25000, creditCardLimits: 15000, loanTermYears: 30 },
    expected: [[935000, 'dti', 5660.01], [926000, 'servicing', 5486.52], [935000, 'dti', 5781.30]],
  },
  {
    inputs: { applicantType: 'single', dependants: 1, netMonthlyIncome: 4000,
      grossAnnualIncome: 65000, monthlyRentalIncome: 0, declaredMonthlyExpenses: 3000,
      existingMonthlyRepayments: 600, existingLoanBalances: 20000, creditCardLimits: 5000, loanTermYears: 30 },
    expected: [[0, 'servicing', 0], [0, 'servicing', 0], [6000, 'servicing', 37.10]],
  },
];

try {
  const health = await request('/health');
  equal(health.status, 'ok', 'API health');
  const lenders = await request('/lenders');
  equal(lenders.length, 3, 'Lender count');
  console.log('✓ API health and lender seed');

  for (const [caseIndex, item] of cases.entries()) {
    const calculation = await request('/calculate', { method: 'POST', body: JSON.stringify(item.inputs) });
    equal(calculation.results.length, 3, `Case ${caseIndex + 1} lender count`);
    for (const [index, result] of calculation.results.entries()) {
      const [amount, limit, repayment] = item.expected[index];
      equal(result.maximumBorrowing, amount, `Case ${caseIndex + 1} ${result.lenderName} amount`);
      equal(result.limitApplied, limit, `Case ${caseIndex + 1} ${result.lenderName} limit`);
      equal(result.monthlyRepayment, repayment, `Case ${caseIndex + 1} ${result.lenderName} repayment`);
    }
  }
  console.log('✓ All nine API reference results');

  const name = `Local smoke test ${new Date().toISOString()}`;
  const saved = await request('/scenarios', { method: 'POST', body: JSON.stringify({ name, inputs: cases[0].inputs }) });
  const reopened = await request(`/scenarios/${saved.id}`);
  equal(reopened.name, name, 'Reopened scenario name');
  equal(reopened.results[0].maximumBorrowing, 579000, 'Reopened result');
  const changed = await request(`/scenarios/${saved.id}`, { method: 'PUT',
    body: JSON.stringify({ name: `${name} edited`, inputs: cases[1].inputs }) });
  equal(changed.results[0].maximumBorrowing, 935000, 'Recalculated saved scenario');
  const list = await request('/scenarios');
  if (!list.some((item) => item.id === saved.id)) throw new Error('Saved scenario missing from list');
  console.log(`✓ Save, reopen, edit, recalculate and list (scenario ${saved.id})`);

  const web = await fetch(webUrl, { signal: AbortSignal.timeout(15000) });
  if (!web.ok) throw new Error(`Frontend returned HTTP ${web.status}`);
  const html = await web.text();
  if (!html.includes('BorrowWise')) throw new Error('Frontend response did not include BorrowWise');
  console.log('✓ Frontend responds');

  if (process.env.SMOKE_AI === '1') {
    const answer = await request('/chat', { method: 'POST', body: JSON.stringify({
      inputs: cases[1].inputs, question: 'Why can this client borrow more from Lender A than Lender B?',
    }) });
    if (!answer.evidence?.length) throw new Error('AI answer had no calculator evidence');
    console.log('✓ AI answer includes calculator evidence');
  }

  console.log('Local smoke test passed.');
} catch (error) {
  console.error('Local smoke test failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
