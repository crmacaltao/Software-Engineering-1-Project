export default function MyAccessRequestsLoading() {
  return (
    <main aria-busy="true" aria-label="Loading access requests" className="mx-auto w-full max-w-4xl animate-pulse px-4 py-8 sm:px-6">
      <div className="h-8 w-40 rounded bg-slate-200" />
      <div className="mt-10 h-12 w-64 rounded bg-slate-200" />
      <div className="mt-6 space-y-4">
        <div className="h-44 rounded-2xl bg-slate-200" />
        <div className="h-44 rounded-2xl bg-slate-200" />
      </div>
    </main>
  );
}
