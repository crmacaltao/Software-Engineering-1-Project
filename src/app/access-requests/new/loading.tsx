export default function NewAccessRequestLoading() {
  return (
    <main aria-busy="true" aria-label="Loading request form" className="mx-auto w-full max-w-2xl animate-pulse px-4 py-8 sm:px-6">
      <div className="h-8 w-40 rounded bg-slate-200" />
      <div className="mt-8 h-[34rem] rounded-2xl bg-slate-200" />
    </main>
  );
}
