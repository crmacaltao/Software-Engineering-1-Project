export default function PageSkeleton({
  wide = false,
}: {
  wide?: boolean;
}) {
  return (
    <main
      aria-busy="true"
      aria-label="Loading page"
      className={`mx-auto w-full animate-pulse px-4 py-8 sm:px-6 ${
        wide ? "max-w-6xl" : "max-w-3xl"
      }`}
    >
      <div className="h-8 w-40 rounded bg-slate-200" />
      <div className="mt-8 h-10 max-w-md rounded bg-slate-200" />
      <div className="mt-3 h-5 max-w-xl rounded bg-slate-200" />
      <div className="mt-7 space-y-4">
        <div className="h-48 rounded-2xl bg-slate-200 sm:h-56" />
        <div className="h-48 rounded-2xl bg-slate-200 sm:h-56" />
      </div>
    </main>
  );
}
