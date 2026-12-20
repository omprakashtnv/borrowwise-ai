import type { SavedScenario } from '../../types/borrowing';

export function SavedScenarios({ saved, selectedId, busy, onOpen }: {
  saved: SavedScenario[];
  selectedId: string | null;
  busy: boolean;
  onOpen: (id: string) => void;
}) {
  return <aside className="rounded-3xl border border-line bg-white p-5 shadow-card">
    <div className="flex items-center justify-between gap-2"><h2 className="font-bold">Saved scenarios</h2><span className="rounded-full bg-canvas px-2 py-1 text-xs font-bold text-muted">{saved.length}</span></div>
    <p className="mt-2 text-sm text-muted">Reopen a scenario to review or update it.</p>
    <div className="mt-5 space-y-2">{saved.length === 0 ? <p className="rounded-xl border border-dashed border-line p-5 text-center text-sm text-muted">No saved scenarios yet.</p> : saved.map((item) => <button type="button" key={item.id} onClick={() => onOpen(item.id)} disabled={busy} className={`w-full rounded-xl border p-3 text-left hover:border-accent disabled:opacity-60 ${selectedId === item.id ? 'border-accent bg-[#eff8f4]' : 'border-line'}`}><span className="block truncate text-sm font-bold">{item.name}</span><span className="mt-1 block text-xs text-muted">Updated {new Date(item.updatedAt).toLocaleDateString('en-AU')}</span></button>)}</div>
  </aside>;
}
