type ToastProps = {
  type: 'success' | 'error';
  title: string;
  message: string;
  onDismiss: () => void;
};

export function Toast({ type, title, message, onDismiss }: ToastProps) {
  const isError = type === 'error';
  return <div className={`fixed right-4 top-4 z-50 flex w-[min(420px,calc(100vw-2rem))] items-start gap-3 rounded-2xl border bg-white p-4 shadow-[0_16px_48px_rgba(23,43,53,.18)] ${isError ? 'border-red-200' : 'border-[#bfe5d6]'}`}
    role={isError ? 'alert' : 'status'} aria-live={isError ? 'assertive' : 'polite'}>
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-black ${isError ? 'bg-red-100 text-red-700' : 'bg-[#e2f4ee] text-accent'}`} aria-hidden="true">
      {isError ? '!' : 'OK'}
    </span>
    <div className="min-w-0 flex-1 pt-0.5">
      <p className={`text-sm font-bold ${isError ? 'text-red-800' : 'text-ink'}`}>{title}</p>
      <p className="mt-1 break-words text-sm leading-5 text-muted">{message}</p>
    </div>
    <button type="button" onClick={onDismiss} aria-label="Dismiss notification" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-lg leading-none text-muted hover:bg-canvas hover:text-ink">×</button>
  </div>;
}
