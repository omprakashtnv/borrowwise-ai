import type { FormEvent } from 'react';
import type { Draft, ScenarioInputs } from '../../types/borrowing';
import { inputGroups } from '../../lib/scenario-form';

export function ClientForm({ draft, errors, scenarioId, busy, onChange, onSubmit }: {
  draft: Draft;
  errors: Partial<Record<keyof ScenarioInputs, string>>;
  scenarioId: string | null;
  busy: boolean;
  onChange: (key: keyof Draft, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return <form onSubmit={onSubmit} noValidate className="overflow-hidden rounded-3xl border border-line bg-white shadow-card">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5 sm:px-8"><div><h2 className="text-xl font-bold">Client details</h2><p className="mt-1 text-sm text-muted">All amounts are in Australian dollars.</p></div><span className="rounded-full bg-canvas px-3 py-1 text-xs font-bold text-muted">{scenarioId ? 'Editing saved scenario' : 'New scenario'}</span></div>
    <div className="space-y-8 px-6 py-7 sm:px-8">
      {inputGroups.map((group, groupIndex) => <section key={group.title} className={groupIndex ? 'border-t border-line pt-7' : ''}>
        <div className="mb-5 flex items-baseline justify-between gap-4"><div><h3 className="font-bold">{group.title}</h3><p className="mt-1 text-sm text-muted">{group.description}</p></div><span className="text-xs font-bold text-[#a1b0b2]">0{groupIndex + 1}</span></div>
        {groupIndex === 0 && <div className="mb-5 grid grid-cols-2 gap-3" role="group" aria-label="Applicant type">
          {(['single', 'couple'] as const).map((option) => <button key={option} type="button" aria-pressed={draft.applicantType === option} onClick={() => onChange('applicantType', option)} className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold capitalize ${draft.applicantType === option ? 'border-accent bg-[#eff8f4] text-accent' : 'border-line bg-white text-muted hover:border-accent'}`}>{option}</button>)}
        </div>}
        <div className="grid gap-4 sm:grid-cols-2">{group.fields.map((field) => <label key={field.key} className="block text-sm font-semibold"><span>{field.label}</span><span className="relative mt-2 block"><input type="number" inputMode="decimal" min={field.key === 'loanTermYears' ? 1 : 0} step={field.step || 'any'} value={draft[field.key]} onChange={(event) => onChange(field.key, event.target.value)} aria-invalid={Boolean(errors[field.key])} aria-describedby={errors[field.key] ? `${field.key}-error` : undefined} className={`w-full rounded-xl border bg-white px-4 py-3 pr-28 text-ink placeholder:text-muted ${errors[field.key] ? 'border-red-400' : 'border-line'}`} /><span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-normal text-muted">{field.suffix}</span></span>{errors[field.key] && <span id={`${field.key}-error`} className="mt-1 block text-xs font-normal text-red-700">{errors[field.key]}</span>}</label>)}</div>
      </section>)}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line bg-[#fbfcfb] px-6 py-5 sm:px-8"><p className="max-w-md text-xs leading-5 text-muted">Indicative comparison based on the lender rules in this demo. Figures are not a lending decision.</p><button type="submit" disabled={busy} className="rounded-xl bg-accent px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#095f53] disabled:opacity-60">{busy ? 'Working…' : 'Compare lenders →'}</button></div>
  </form>;
}
