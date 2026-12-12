export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Đang tải">
      <div className="skeleton h-36 !rounded-3xl" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-52" />)}
        </div>
        <div className="skeleton h-72" />
      </div>
    </div>
  );
}
