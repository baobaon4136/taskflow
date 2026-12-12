export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Đang tải dự án">
      <div className="skeleton h-40 !rounded-3xl" />
      <div className="skeleton h-20" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-3 rounded-xl bg-slate-200/50 p-3 dark:bg-slate-800/40">
            <div className="skeleton h-5 w-1/2 !rounded-md" />
            <div className="skeleton h-20" /><div className="skeleton h-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
