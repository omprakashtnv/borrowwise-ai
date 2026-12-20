'use client';

import { useEffect, useState, type FormEvent } from 'react';
import type { Calculation, Draft, FullScenario, ScenarioInputs } from '../types/borrowing';
import { initialDraft, fromInputs, parseDraft } from '../lib/scenario-form';
import { api } from '../services/api';
import { ClientForm } from '../components/calculator/client-form';
import { ResultCard } from '../components/lenders/result-card';
import { SavedScenarios } from '../components/scenarios/saved-scenarios';
import { StatusBanner } from '../components/ui/status-banner';
import { ChatPanel } from '../components/chat/chat-panel';
import { useSavedScenarios } from '../hooks/use-saved-scenarios';

export default function HomePage() {
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [errors, setErrors] = useState<Partial<Record<keyof ScenarioInputs, string>>>({});
  const [calculation, setCalculation] = useState<Calculation | null>(null);
  const { saved, loadError, refresh } = useSavedScenarios();
  const [scenarioId, setScenarioId] = useState<string | null>(null);
  const [scenarioName, setScenarioName] = useState('');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => { if (loadError) setError(loadError); }, [loadError]);

  function change(key: keyof Draft, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setDirty(true);
    setNotice('');
  }

  async function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(''); setNotice('');
    const parsed = parseDraft(draft);
    setErrors(parsed.errors);
    if (!parsed.value) return;
    setBusy(true);
    try {
      const data = await api<Calculation>('/calculate', { method: 'POST', body: JSON.stringify(parsed.value) });
      setCalculation(data);
      setDirty(false);
      setNotice('Comparison updated.');
      document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Calculation failed.'); }
    finally { setBusy(false); }
  }

  async function saveScenario() {
    if (!calculation || dirty) return;
    if (!scenarioName.trim()) { setError('Enter a scenario name before saving.'); return; }
    setError(''); setBusy(true);
    try {
      const result = await api<FullScenario>(scenarioId ? `/scenarios/${scenarioId}` : '/scenarios', {
        method: scenarioId ? 'PUT' : 'POST',
        body: JSON.stringify({ name: scenarioName.trim(), inputs: calculation.inputs }),
      });
      setScenarioId(result.id);
      await refresh();
      setNotice('Scenario saved.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save scenario.'); }
    finally { setBusy(false); }
  }

  async function openScenario(id: string) {
    setError(''); setNotice(''); setBusy(true);
    try {
      const result = await api<FullScenario>(`/scenarios/${id}`);
      setDraft(fromInputs(result.inputs));
      setCalculation({ inputs: result.inputs, results: result.results });
      setScenarioName(result.name);
      setScenarioId(result.id);
      setDirty(false);
      setErrors({});
      setNotice(`Opened “${result.name}”.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not open scenario.'); }
    finally { setBusy(false); }
  }

  function newScenario() {
    setDraft(initialDraft); setCalculation(null); setScenarioId(null); setScenarioName('');
    setDirty(false); setErrors({}); setError(''); setNotice('New scenario ready.');
  }

  const highest = calculation ? Math.max(...calculation.results.map((result) => result.maximumBorrowing)) : 0;
  const printMoney = (value: number, cents = false) => new Intl.NumberFormat('en-AU', {
    style: 'currency', currency: 'AUD', minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0,
  }).format(value);

  return <div className="min-h-screen">
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-5 lg:px-10">
        <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-lg font-black text-white">B</span><span className="text-xl font-bold tracking-tight">BorrowWise<span className="text-accent">.</span></span></div>
        <div className="flex items-center gap-5"><span className="hidden text-sm font-medium text-muted sm:block">Broker workspace <span className="mx-2 text-line">|</span> Lending comparison</span><a href="/admin" className="text-sm font-semibold text-accent hover:underline">Lender admin</a></div>
      </div>
    </header>

    <main className="mx-auto max-w-[1440px] px-5 pb-20 pt-10 lg:px-10">
      <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-2 text-xs font-bold uppercase tracking-[.22em] text-accent">Borrowing power</p><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">One client. Three lender views.</h1><p className="mt-3 max-w-2xl text-muted">Enter a client scenario to compare borrowing limits and see the numbers behind every result.</p></div>
        <button type="button" onClick={newScenario} className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold shadow-card hover:border-accent">+ New scenario</button>
      </div>

      <StatusBanner error={error} notice={notice} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-7">
          <ClientForm draft={draft} errors={errors} scenarioId={scenarioId} busy={busy} onChange={change} onSubmit={calculate} />

          {calculation && <section id="results" className="scroll-mt-6 space-y-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="mb-1 text-xs font-bold uppercase tracking-[.22em] text-accent">Comparison</p><h2 className="text-2xl font-bold">Lender results</h2></div><p className="text-sm text-muted">{dirty ? 'Inputs changed — recalculate to refresh results.' : 'Based on the current client details.'}</p></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{calculation.results.map((result) => <ResultCard key={result.lenderId} result={result} best={result.maximumBorrowing === highest && highest > 0} />)}</div>
            <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-white p-5 shadow-card"><label className="min-w-[200px] flex-1 text-sm font-semibold">Scenario name<input type="text" maxLength={100} placeholder="e.g. Taylor family — first review" value={scenarioName} onChange={(event) => setScenarioName(event.target.value)} className="mt-2 block w-full rounded-xl border border-line px-4 py-3" /></label><button type="button" onClick={saveScenario} disabled={busy || dirty} className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white hover:bg-[#2b4754] disabled:opacity-50">{scenarioId ? 'Update scenario' : 'Save scenario'}</button>{dirty && <p className="w-full text-xs text-muted">Recalculate before saving your changes.</p>}</div>
            <button type="button" onClick={() => window.print()} disabled={dirty} className="rounded-xl border border-line bg-white px-5 py-3 text-sm font-bold hover:border-accent disabled:opacity-50">Export client PDF</button>
            {dirty && <p className="text-xs text-muted">Recalculate before exporting your changes.</p>}
            <section id="print-report" className="print-only" aria-label="Client borrowing comparison PDF">
              <h1>BorrowWise borrowing comparison</h1>
              <p className="print-subtitle">{scenarioName.trim() || 'Client scenario'} · Prepared {new Date().toLocaleDateString('en-AU')}</p>
              <h2>Scenario details</h2>
              <dl className="print-inputs">
                <div><dt>Applicant type</dt><dd>{calculation.inputs.applicantType}</dd></div>
                <div><dt>Dependants</dt><dd>{calculation.inputs.dependants}</dd></div>
                <div><dt>Net monthly income</dt><dd>{printMoney(calculation.inputs.netMonthlyIncome)}</dd></div>
                <div><dt>Gross annual income</dt><dd>{printMoney(calculation.inputs.grossAnnualIncome)}</dd></div>
                <div><dt>Monthly rental income</dt><dd>{printMoney(calculation.inputs.monthlyRentalIncome)}</dd></div>
                <div><dt>Declared monthly expenses</dt><dd>{printMoney(calculation.inputs.declaredMonthlyExpenses)}</dd></div>
                <div><dt>Existing monthly repayments</dt><dd>{printMoney(calculation.inputs.existingMonthlyRepayments)}</dd></div>
                <div><dt>Existing loan balances</dt><dd>{printMoney(calculation.inputs.existingLoanBalances)}</dd></div>
                <div><dt>Credit card limits</dt><dd>{printMoney(calculation.inputs.creditCardLimits)}</dd></div>
                <div><dt>Loan term</dt><dd>{calculation.inputs.loanTermYears} years</dd></div>
              </dl>
              <h2>Lender comparison</h2>
              <table className="print-table"><thead><tr><th>Lender</th><th>Maximum borrowing</th><th>Monthly repayment</th><th>Applied limit</th><th>Expenses used</th><th>Monthly surplus</th></tr></thead>
                <tbody>{calculation.results.map((result) => <tr key={result.lenderId}><td>{result.lenderName}</td><td>{printMoney(result.maximumBorrowing)}</td><td>{printMoney(result.monthlyRepayment, true)}</td><td>{result.limitApplied === 'dti' ? 'DTI' : 'Servicing'}</td><td>{printMoney(result.expensesUsed)}</td><td>{printMoney(result.monthlySurplus)}</td></tr>)}</tbody>
              </table>
              <p className="print-disclaimer">Illustrative comparison only. These calculations do not represent lender approval, a credit decision, or personal financial advice. Confirm current lender policy and client information before relying on this comparison.</p>
            </section>
          </section>}
        </div>

        <div className="space-y-5 lg:sticky lg:top-6">
          {calculation && <ChatPanel key={JSON.stringify(calculation.inputs)} inputs={calculation.inputs} dirty={dirty} />}
          <SavedScenarios saved={saved} selectedId={scenarioId} busy={busy} onOpen={openScenario} />
        </div>
      </div>
    </main>
  </div>;
}
