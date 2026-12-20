import { readFile } from 'node:fs/promises';

const evaluation = JSON.parse(await readFile(new URL('./ai-evaluation-set.json', import.meta.url), 'utf8'));
const apiUrl = (process.env.BORROWWISE_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');

function mentionsAllGroups(answer, groups = []) {
  const normalized = answer.toLowerCase();
  return groups.every((group) => group.some((term) => normalized.includes(term.toLowerCase())));
}

function matchesChanges(evidence, expectedChanges = {}) {
  if (Object.keys(expectedChanges).length === 0) return true;
  return evidence.some((item) => Object.entries(expectedChanges).every(([key, expected]) => {
    const actual = item.changes?.[key];
    return typeof expected === 'number' && typeof actual === 'number'
      ? Math.abs(actual - expected) < 1e-9
      : actual === expected;
  }));
}

let correct = 0;
for (const item of evaluation.cases) {
  const checks = [];
  try {
    const response = await fetch(`${apiUrl}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: item.question, inputs: evaluation.inputs }),
      signal: AbortSignal.timeout(240_000),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${data.message || 'request failed'}`);
    const answer = typeof data.answer === 'string' ? data.answer : '';
    const evidence = Array.isArray(data.evidence) ? data.evidence : [];
    checks.push((evidence.length > 0) === item.expectEvidence);
    if (item.expectEvidence) checks.push(evidence.every((entry) => Array.isArray(entry.lenders) && entry.lenders.length === 3));
    if (item.expectedChanges) checks.push(matchesChanges(evidence, item.expectedChanges));
    checks.push(mentionsAllGroups(answer, item.answerMustMentionAny));
    const passed = checks.every(Boolean);
    if (passed) correct++;
    console.log(`${passed ? 'PASS' : 'FAIL'} ${item.id}: ${item.question}`);
    if (!passed) console.log(`  Expected: ${item.expectedAnswer}\n  Answer: ${answer || '(empty)'}`);
  } catch (error) {
    console.log(`ERROR ${item.id}: ${error instanceof Error ? error.message : 'unknown error'}`);
  }
}

console.log(`\nAI evaluation: ${correct}/${evaluation.cases.length} correct (${Math.round(correct / evaluation.cases.length * 100)}%).`);
if (correct !== evaluation.cases.length) process.exitCode = 1;
