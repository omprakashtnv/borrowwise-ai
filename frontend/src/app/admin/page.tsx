'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { Toast } from '../../components/ui/toast';
import { api } from '../../services/api';

type Lender = {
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
};
type RuleKey = Exclude<keyof Lender, 'id' | 'name'>;
type Mode = 'edit' | 'create';
type ToastState = { type: 'success' | 'error'; title: string; message: string };

const fields: { key: RuleKey; label: string; description: string; step: string; suffix: string; group: 'assessment' | 'income' | 'expenses' }[] = [
  { key: 'annualInterestRatePercent', label: 'Annual interest rate', description: 'Used to calculate the client repayment.', step: '0.01', suffix: '% p.a.', group: 'assessment' },
  { key: 'assessmentBufferPercent', label: 'Assessment buffer', description: 'Added to the rate for servicing capacity.', step: '0.01', suffix: '%', group: 'assessment' },
  { key: 'maximumDti', label: 'Maximum debt-to-income', description: 'Gross annual income multiplier cap.', step: '0.1', suffix: '× income', group: 'assessment' },
  { key: 'rentalIncomeShare', label: 'Counted rental income', description: 'Share of rental income included.', step: '0.01', suffix: 'share (0–1)', group: 'income' },
  { key: 'monthlyCardCommitmentShare', label: 'Card limit commitment', description: 'Monthly commitment applied to card limits.', step: '0.001', suffix: 'share (0–1)', group: 'income' },
  { key: 'minimumSingleExpenses', label: 'Single household minimum', description: 'Minimum monthly expenses for one applicant.', step: '50', suffix: 'AUD / mo', group: 'expenses' },
  { key: 'minimumCoupleExpenses', label: 'Couple household minimum', description: 'Minimum monthly expenses for two applicants.', step: '50', suffix: 'AUD / mo', group: 'expenses' },
  { key: 'minimumPerDependant', label: 'Per dependant minimum', description: 'Monthly expense floor for each dependant.', step: '50', suffix: 'AUD / mo', group: 'expenses' },
];

const groups = [
  { id: 'assessment', title: 'Rate and borrowing caps', description: 'Assessment assumptions that shape servicing and DTI limits.' },
  { id: 'income', title: 'Income and commitments', description: 'How rental income and revolving credit are treated.' },
  { id: 'expenses', title: 'Household expense floors', description: 'Minimum expenses applied by household type.' },
] as const;

const money = (value: number) => new Intl.NumberFormat('en-AU', {
  style: 'currency', currency: 'AUD', maximumFractionDigits: 0,
}).format(value);

export default function LenderAdminPage() {
  const [lenders, setLenders] = useState<Lender[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [mode, setMode] = useState<Mode>('edit');
  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [values, setValues] = useState<Partial<Record<RuleKey, number>>>({});
  const [adminKey, setAdminKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  async function loadLenders(preferredId?: string) {
    const items = await api<Lender[]>('/lenders');
    setLenders(items);
    const next = items.find((item) => item.id === preferredId) || items[0];
    if (next) {
      setSelectedId(next.id);
      setValues(next);
    } else {
      setSelectedId('');
      setValues({});
    }
  }

  useEffect(() => {
    loadLenders().catch((reason) => setToast({ type: 'error', title: 'Could not load lenders', message: reason instanceof Error ? reason.message : 'Please try again.' }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timeout);
  }, [toast]);

  function chooseMode(next: Mode) {
    setMode(next);
    setToast(null); setAdminKey('');
    if (next === 'create') {
      setNewId(''); setNewName(''); setValues({});
    } else {
      const current = lenders.find((item) => item.id === selectedId) || lenders[0];
      setSelectedId(current?.id || '');
      setValues(current || {});
    }
  }

  function selectLender(id: string) {
    const lender = lenders.find((item) => item.id === id);
    setSelectedId(id); setValues(lender || {}); setToast(null);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setToast(null);
    try {
      const payload = mode === 'create' ? { id: newId, name: newName, ...values } : values;
      const saved = await api<Lender>(mode === 'create' ? '/lenders' : `/lenders/${selectedId}/rules`, {
        method: mode === 'create' ? 'POST' : 'PUT',
        headers: { 'x-admin-key': adminKey },
        body: JSON.stringify(payload),
      });
      setAdminKey('');
      await loadLenders(saved.id);
      setMode('edit');
      setToast({ type: 'success', title: mode === 'create' ? 'Lender added' : 'Rules saved', message: mode === 'create' ? `${saved.name} is ready for future comparisons.` : `${saved.name} rules apply to future comparisons.` });
    } catch (reason) {
      setToast({ type: 'error', title: mode === 'create' ? 'Could not add lender' : 'Could not save rules', message: reason instanceof Error ? reason.message : 'Please review the fields and try again.' });
    } finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-canvas">
    {toast && <Toast type={toast.type} title={toast.title} message={toast.message} onDismiss={() => setToast(null)} />}
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-3 text-sm font-bold text-ink hover:text-accent">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-lg font-black text-white">B</span>
          BorrowWise <span className="font-medium text-muted">/ Admin</span>
        </Link>
        <Link href="/" className="rounded-xl border border-line px-4 py-2 text-sm font-semibold hover:border-accent">Back to workspace</Link>
      </div>
    </header>

    <div className="mx-auto max-w-6xl px-5 py-9 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[.22em] text-accent">Policy management</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Lender rules</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">Manage the assumptions behind each lender comparison. Changes apply to future calculations; saved scenario snapshots stay as recorded.</p>
        </div>
        <div className="rounded-2xl border border-line bg-white px-4 py-3 text-sm shadow-card">
          <span className="block text-xs font-semibold uppercase tracking-wide text-muted">Configured lenders</span>
          <span className="mt-1 block text-2xl font-bold">{lenders.length}</span>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-2 rounded-2xl border border-line bg-white p-2 shadow-card" role="tablist" aria-label="Lender administration mode">
        <button type="button" role="tab" aria-selected={mode === 'edit'} onClick={() => chooseMode('edit')}
          className={`rounded-xl px-4 py-2.5 text-sm font-bold ${mode === 'edit' ? 'bg-ink text-white' : 'text-muted hover:bg-canvas'}`}>Edit a lender</button>
        <button type="button" role="tab" aria-selected={mode === 'create'} onClick={() => chooseMode('create')}
          className={`rounded-xl px-4 py-2.5 text-sm font-bold ${mode === 'create' ? 'bg-ink text-white' : 'text-muted hover:bg-canvas'}`}>+ Add lender</button>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[290px_minmax(0,1fr)]">
        <aside className="rounded-3xl border border-line bg-white p-4 shadow-card">
          <div className="px-2 pb-3">
            <h2 className="font-bold">Current lenders</h2>
            <p className="mt-1 text-xs leading-5 text-muted">Choose a policy to inspect or edit.</p>
          </div>
          {loading ? <p className="p-4 text-sm text-muted">Loading lender rules…</p> : lenders.length === 0
            ? <p className="rounded-2xl border border-dashed border-line p-4 text-sm leading-5 text-muted">No lenders yet. Add the first lender to enable comparisons.</p>
            : <div className="space-y-2">{lenders.map((lender) => <button key={lender.id} type="button" disabled={mode === 'create'} onClick={() => selectLender(lender.id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${selectedId === lender.id && mode === 'edit' ? 'border-accent bg-[#eff8f4]' : 'border-line hover:border-accent'} disabled:cursor-default disabled:opacity-60`}>
              <span className="flex items-center justify-between gap-2"><strong className="text-sm">{lender.name}</strong><span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold uppercase text-muted">{lender.id}</span></span>
              <span className="mt-2 block text-xs text-muted">{lender.annualInterestRatePercent.toFixed(2)}% rate <span className="mx-1">·</span> {lender.maximumDti}× DTI</span>
            </button>)}</div>}
        </aside>

        <form onSubmit={save} className="space-y-5">
          <section className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-6">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e2f4ee] text-sm font-black text-accent">01</span>
              <div><h2 className="font-bold">{mode === 'create' ? 'New lender identity' : 'Select lender'}</h2><p className="mt-1 text-xs leading-5 text-muted">{mode === 'create' ? 'Set a stable ID and display name for this lender.' : 'Choose a lender from the list to edit its assumptions.'}</p></div>
            </div>
            {mode === 'create' ? <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">Lender ID
                <input required maxLength={32} pattern="[A-Za-z0-9_-]+" value={newId} onChange={(event) => setNewId(event.target.value.toLowerCase())} placeholder="e.g. lender-d" className="mt-2 block w-full rounded-xl border border-line px-4 py-3" />
                <span className="mt-1 block text-xs font-normal text-muted">Unique, lowercase letters, numbers, hyphens, or underscores.</span>
              </label>
              <label className="block text-sm font-semibold">Display name
                <input required maxLength={80} value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="e.g. Lender D" className="mt-2 block w-full rounded-xl border border-line px-4 py-3" />
              </label>
            </div> : <select required value={selectedId} onChange={(event) => selectLender(event.target.value)} disabled={loading || lenders.length === 0} className="block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold">
              {lenders.length === 0 && <option value="">No lenders available</option>}
              {lenders.map((lender) => <option key={lender.id} value={lender.id}>{lender.name}</option>)}
            </select>}
          </section>

          {groups.map((group, index) => <section key={group.id} className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-6">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-canvas text-sm font-black text-muted">0{index + 2}</span>
              <div><h2 className="font-bold">{group.title}</h2><p className="mt-1 text-xs leading-5 text-muted">{group.description}</p></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.filter((field) => field.group === group.id).map((field) => <label key={field.key} className="block text-sm font-semibold">{field.label}
                <span className="mt-1 block min-h-8 text-xs font-normal leading-4 text-muted">{field.description}</span>
                <div className="admin-rule-field mt-2 flex items-center rounded-xl border border-line px-3">
                  <input type="number" required min={field.key === 'annualInterestRatePercent' ? '0.01' : '0'} max={field.key === 'rentalIncomeShare' || field.key === 'monthlyCardCommitmentShare' ? '1' : undefined} step={field.step}
                    value={values[field.key] ?? ''}
                    onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value === '' ? undefined : Number(event.target.value) }))}
                    disabled={mode === 'edit' && !selectedId}
                    className="admin-rule-input w-full py-3 disabled:bg-white" />
                  <span className="whitespace-nowrap pl-2 text-xs font-medium text-muted">{field.suffix}</span>
                </div>
              </label>)}
            </div>
          </section>)}

          <section className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-6">
            <div className="mb-4 flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-canvas text-sm font-black text-muted">04</span>
              <div><h2 className="font-bold">Administrator confirmation</h2><p className="mt-1 text-xs leading-5 text-muted">The API checks this key before creating or changing lender rules.</p></div>
            </div>
            <label className="block text-sm font-semibold">Admin key
              <input type="password" required autoComplete="current-password" value={adminKey} onChange={(event) => setAdminKey(event.target.value)} className="mt-2 block w-full rounded-xl border border-line px-4 py-3" />
              <span className="mt-1 block text-xs font-normal text-muted">Used for this request and cleared after a successful save. Set it as `LENDER_ADMIN_KEY` on the API server.</span>
            </label>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <p className="max-w-md text-xs leading-5 text-muted">Check these assumptions against the lender policy before saving. They change future comparison results.</p>
              <button type="submit" disabled={busy || loading || !adminKey || (mode === 'edit' && !selectedId)} className="rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-[#117253] disabled:cursor-not-allowed disabled:opacity-50">
                {busy ? 'Saving…' : mode === 'create' ? 'Add lender' : 'Save rule changes'}
              </button>
            </div>
          </section>
        </form>
      </div>
    </div>
  </main>;
}
