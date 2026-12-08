export default function OrganizationsLoading() {
  return (
    <main aria-busy="true" aria-label="Loading organizations" className="mx-auto w-full max-w-6xl animate-pulse px-4 py-8 sm:px-6">
      <div className="h-8 w-40 rounded bg-slate-200" />
      <div className="mt-12 h-10 w-72 rounded bg-slate-200" />
      <div className="mt-6 h-24 rounded-2xl bg-slate-200" />
      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-48 rounded-2xl bg-slate-200" />
        ))}
      </div>
    </main>
  );
}
