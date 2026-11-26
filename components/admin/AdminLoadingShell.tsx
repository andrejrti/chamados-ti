export default function AdminLoadingShell() {
  return (
    <div className="min-h-screen bg-slate-100 flex">
      <div className="hidden lg:block w-64 shrink-0 border-r border-slate-800 bg-slate-900 p-4 space-y-4">
        <div className="h-12 rounded-xl bg-slate-800 animate-pulse" />
        <div className="space-y-2 pt-4">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-10 rounded-xl bg-slate-800/70 animate-pulse"
            />
          ))}
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="border-b border-slate-200/80 bg-white">
          <div className="w-full px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
            <div className="h-6 w-44 rounded bg-slate-200 animate-pulse" />
            <div className="h-9 w-32 rounded-xl bg-slate-100 animate-pulse" />
          </div>
        </div>

        <div className="w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[0, 1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-24 rounded-2xl border border-slate-200 bg-white animate-pulse"
              />
            ))}
          </div>
          <div className="h-80 rounded-2xl border border-slate-200 bg-white animate-pulse" />
        </div>
      </div>
    </div>
  );
}
