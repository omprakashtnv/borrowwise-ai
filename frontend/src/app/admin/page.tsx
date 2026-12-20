'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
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

const fields: { key: RuleKey; label: string; step: string; suffix: string }[] = [
  { key: 'annualInterestRatePercent', label: 'Annual interest rate', step: '0.01', suffix: '%' },
  { key: 'assessmentBufferPercent', label: 'Assessment buffer', step: '0.01', suffix: '%' },
  { key: 'rentalIncomeShare', label: 'Counted rental income', step: '0.01', suffix: 'share (0–1)' },
  { key: 'monthlyCardCommitmentShare', label: 'Card limit commitment', step: '0.001', suffix: 'share (0–1)' },
  { key: 'minimumSingleExpenses', label: 'Minimum single expenses', step: '50', suffix: 'AUD / month' },
  { key: 'minimumCoupleExpenses', label: 'Minimum couple expenses', step: '50', suffix: 'AUD / month' },
  { key: 'minimumPerDependant', label: 'Minimum per dependant', step: '50', suffix: 'AUD / month' },
  { key: 'maximumDti', label: 'Maximum debt-to-income', step: '0.1', suffix: '× gross income' },
];

export default function LenderAdminPage() {
  const [lenders, setLenders] = useState<Lender[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [values, setValues] = useState<Partial<Record<RuleKey, number>>>({});
  const [adminKey, setAdminKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api<Lender[]>('/lenders').then((items) => {
      setLenders(items);
      if (items[0]) {
        setSelectedId(items[0].id);
        setValues(items[0]);
      }
    }).catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not load lenders.'));
  }, []);

  function selectLender(id: string) {
    const lender = lenders.find((item) => item.id === id);
    setSelectedId(id);
    setValues(lender || {});
    setNotice(''); setError('');
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setNotice(''); setError('');
    try {
      const updated = await api<Lender>(`/lenders/${selectedId}/rules`, {
        method: 'PUT',
        headers: { 'x-admin-key': adminKey },
        body: JSON.stringify(values),
      });
      setLenders((current) => current.map((item) => item.id === updated.id ? updated : item));
      setValues(updated);
      setNotice(`${updated.name} rules saved. Future comparisons will use these values.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save lender rules.');
    } finally { setBusy(false); }
  }

  return <main className="mx-auto min-h-screen max-w-3xl px-5 py-10">
    <Link href="/" className="text-sm font-semibold text-accent">← Back to BorrowWise</Link>
    <p className="mb-2 mt-8 text-xs font-bold uppercase tracking-[.22em] text-accent">Administration</p>
    <h1 className="text-3xl font-bold tracking-tight">Lender rules</h1>
    <p className="mt-3 text-sm leading-6 text-muted">Edit the assumptions used by the borrowing calculator. Changes apply to future comparisons; previously saved scenario snapshots remain as saved.</p>
    <form onSubmit={save} className="mt-7 space-y-6 rounded-3xl border border-line bg-white p-6 shadow-card">
      <label className="block text-sm font-semibold">Lender
        <select value={selectedId} onChange={(event) => selectLender(event.target.value)} className="mt-2 block w-full rounded-xl border border-line px-4 py-3">
          {lenders.map((lender) => <option key={lender.id} value={lender.id}>{lender.name}</option>)}
        </select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => <label key={field.key} className="block text-sm font-semibold">{field.label}
          <div className="mt-2 flex items-center rounded-xl border border-line px-3">
            <input type="number" required min="0" step={field.step} value={values[field.key] ?? ''}
              onChange={(event) => setValues((current) => ({ ...current, [field.key]: Number(event.target.value) }))}
              className="w-full py-3 outline-none" />
            <span className="whitespace-nowrap pl-2 text-xs font-normal text-muted">{field.suffix}</span>
          </div>
        </label>)}
      </div>
      <label className="block text-sm font-semibold">Admin key
        <input type="password" required autoComplete="current-password" value={adminKey} onChange={(event) => setAdminKey(event.target.value)} className="mt-2 block w-full rounded-xl border border-line px-4 py-3" />
        <span className="mt-1 block text-xs font-normal text-muted">Sent only to the API for this save; it is not stored in the browser.</span>
      </label>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-[#eff8f4] p-3 text-sm text-accent">{notice}</p>}
      <button type="submit" disabled={busy || !selectedId} className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save lender rules'}</button>
    </form>
  </main>;
}
