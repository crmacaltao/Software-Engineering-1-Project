export default function AdminAccessRequestsLoading() {
  return (
    <main aria-busy="true" aria-label="Loading access request review" className="mx-auto w-full max-w-5xl animate-pulse px-4 py-8 sm:px-6">
      <div className="h-8 w-40 rounded bg-slate-200" />
      <div className="mt-10 h-12 w-80 rounded bg-slate-200" />
      <div className="mt-6 space-y-4">
        <div className="h-64 rounded-2xl bg-slate-200" />
        <div className="h-64 rounded-2xl bg-slate-200" />
      </div>
    </main>
  );
}
