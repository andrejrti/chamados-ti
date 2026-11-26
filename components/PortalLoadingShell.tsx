export default function PortalLoadingShell() {
  return (
    <div className="flex-1 flex flex-col">
      <div className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-slate-200 animate-pulse" />
            <div className="space-y-2">
              <div className="h-4 w-44 rounded bg-slate-200 animate-pulse" />
              <div className="h-3 w-52 rounded bg-slate-100 animate-pulse" />
            </div>
          </div>
          <div className="h-9 w-48 rounded-xl bg-slate-100 animate-pulse" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        <div className="h-96 rounded-2xl border border-slate-200 bg-white animate-pulse" />
      </div>
    </div>
  );
}
