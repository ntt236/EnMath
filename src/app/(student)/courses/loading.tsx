export default function CoursesLoading() {
  return (
    <div className="min-h-screen bg-canvas">
      <div className="sticky top-0 z-30 bg-canvas pb-2 pt-3">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="h-14 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      </div>

      <main className="mx-auto max-w-5xl space-y-6 px-4 pb-10 pt-3 sm:px-6 sm:pt-4">
        <div className="h-16 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
