export function StatusBanner({
  error,
  notice,
}: {
  error: string;
  notice: string;
}) {
  if (!error && !notice) return null;
  return (
    <div
      role={error ? "alert" : "status"}
      className={`mb-5 rounded-xl border px-4 py-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-800" : "border-[#cce9df] bg-[#eaf7f1] text-[#175e50]"}`}
    >
      {error || notice}
    </div>
  );
}
