export default function LessonLoading() {
  return (
    <div className="min-h-screen bg-canvas">
      <div className="sticky top-0 z-30 bg-canvas pb-2 pt-3">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="h-14 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 pt-2 sm:px-6">
        <div className="flex gap-4 border-b border-slate-200 pb-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-5 w-20 animate-pulse rounded bg-slate-200"
            />
          ))}
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="h-10 animate-pulse rounded-lg bg-slate-200/70" />
          <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      </main>
    </div>
  );
}
