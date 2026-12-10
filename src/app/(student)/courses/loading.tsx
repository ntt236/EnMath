export default function CoursesLoading() {
  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: "#DBEAFE",
        backgroundImage: `
          linear-gradient(to right, rgba(37, 99, 235, 0.11) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(37, 99, 235, 0.11) 1px, transparent 1px),
          linear-gradient(135deg, #BFDBFE 0%, #DBEAFE 48%, #C7D2FE 100%)
        `,
        backgroundSize: "32px 32px, 32px 32px, 100% 100%",
      }}
    >
      <div
        className="h-16 w-full border-b-2 border-slate-900"
        style={{
          backgroundImage:
            "linear-gradient(90deg, #1D4ED8 0%, #4338CA 50%, #7E22CE 100%)",
        }}
      />
      <main className="mx-auto max-w-4xl space-y-6 px-4 pb-16 pt-6 xl:max-w-6xl">
        <div className="h-44 animate-pulse rounded-3xl border-2 border-slate-900 bg-white/70" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-80 animate-pulse rounded-2xl border-2 border-slate-900/30 bg-white/80"
            />
          ))}
        </div>
      </main>
    </div>
  );
}
