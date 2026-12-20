import type { BorrowingResult } from '../../types/borrowing';
import { money } from '../../lib/format';

export function ResultCard({ result, best }: { result: BorrowingResult; best: boolean }) {
  return <article className={`rounded-3xl border p-5 shadow-card sm:p-6 ${best ? 'border-accent bg-white ring-2 ring-accent/10' : 'border-line bg-white'}`}>
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-lg font-bold">{result.lenderName}</h3>
      {best && <span className="rounded-full bg-[#e2f4ee] px-3 py-1 text-xs font-bold text-accent">Highest offer</span>}
    </div>
    <p className="mt-7 text-xs font-bold uppercase tracking-[.15em] text-muted">Maximum borrowing</p>
    <p className="mt-1 text-4xl font-bold tracking-tight text-ink">{money(result.maximumBorrowing)}</p>
    <div className="mt-5 flex items-end justify-between border-b border-line pb-5">
      <div><p className="text-sm text-muted">Monthly repayment</p><p className="mt-1 text-xl font-bold">{money(result.monthlyRepayment, 2)}</p></div>
      <span className="rounded-full bg-canvas px-3 py-1 text-xs font-semibold text-muted">{result.limitApplied === 'dti' ? 'DTI limit' : 'Servicing limit'}</span>
    </div>
    <details className="group mt-4">
      <summary className="cursor-pointer select-none text-sm font-bold text-accent">See calculation breakdown <span className="inline-block transition-transform group-open:rotate-180">⌄</span></summary>
      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex justify-between gap-3"><dt className="text-muted">Expenses used</dt><dd className="font-semibold">{money(result.expensesUsed)} / mo</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-muted">Monthly surplus</dt><dd className="font-semibold">{money(result.monthlySurplus)} / mo</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-muted">Servicing limit</dt><dd className="font-semibold">{money(result.servicingLimit)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-muted">DTI limit</dt><dd className="font-semibold">{money(result.dtiLimit)}</dd></div>
      </dl>
    </details>
  </article>;
}
