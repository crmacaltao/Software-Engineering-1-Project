export default function OrganizationLoading() {
  return (
    <main aria-busy="true" aria-label="Loading organization" className="mx-auto w-full max-w-5xl animate-pulse px-4 py-8 sm:px-6">
      <div className="h-8 w-40 rounded bg-slate-200" />
      <div className="mt-8 h-72 rounded-2xl bg-slate-200" />
      <div className="mt-9 h-8 w-48 rounded bg-slate-200" />
      <div className="mt-4 space-y-4">
        <div className="h-32 rounded-2xl bg-slate-200" />
        <div className="h-32 rounded-2xl bg-slate-200" />
      </div>
    </main>
  );
}
