export default function TeacherPageLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas lg:flex-row">
      <aside className="hidden border-r border-line bg-surface lg:block lg:w-64 lg:shrink-0">
        <div className="space-y-3 p-4">
          <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-9 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-9 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-9 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-9 animate-pulse rounded-lg bg-slate-100" />
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl space-y-5">
          <div className="h-10 w-72 animate-pulse rounded-lg bg-slate-200/80" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
          <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      </main>
    </div>
  );
}
