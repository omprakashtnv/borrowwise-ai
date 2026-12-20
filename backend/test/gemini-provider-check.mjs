const key = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';

if (!key) {
  console.error('Gemini API check: GEMINI_API_KEY is not configured.');
  process.exit(1);
}

const fields = {
  applicantType: { type: ['string', 'null'], enum: ['single', 'couple', null] },
};
for (const name of ['dependants', 'netMonthlyIncome', 'grossAnnualIncome', 'monthlyRentalIncome',
  'declaredMonthlyExpenses', 'existingMonthlyRepayments', 'existingLoanBalances', 'creditCardLimits', 'loanTermYears']) {
  fields[name] = { type: ['number', 'null'] };
}

try {
  const response = await fetch('https://generativelanguage.googleapis.com/v1/interactions', {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      store: false,
      input: [{ type: 'user_input', content: [{ type: 'text', text: 'Call calculate_borrowing_power exactly once with label Provider check and every changes value null.' }] }],
      tools: [{
        type: 'function', name: 'calculate_borrowing_power', description: 'Test function calling.',
        parameters: { type: 'object', properties: {
          label: { type: 'string' },
          changes: { type: 'object', properties: fields, required: Object.keys(fields), additionalProperties: false },
        }, required: ['label', 'changes'], additionalProperties: false },
      }],
    }),
    signal: AbortSignal.timeout(60000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof result?.error?.message === 'string'
      ? result.error.message.replace(/[\r\n\t]+/g, ' ').slice(0, 300)
      : '';
    console.error(`Gemini API check: HTTP ${response.status}${message ? `: ${message}` : '.'}`);
    process.exitCode = 1;
  } else {
    const called = (result.steps || []).some((step) => step.type === 'function_call' && step.name === 'calculate_borrowing_power');
    console.log(`Gemini API auth: OK (${model})`);
    console.log(`Function calling: ${called ? 'OK' : 'no function call returned'}`);
    if (!called) process.exitCode = 1;
  }
} catch (error) {
  console.error(`Gemini API check: network/request failed (${error?.name || 'error'}).`);
  process.exitCode = 1;
}
