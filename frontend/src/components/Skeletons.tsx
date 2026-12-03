import { AlertCircle, RefreshCw, ServerCrash } from "lucide-react";

export function ErrorStateCard({
  title = "Unable to load telemetry",
  message,
  endpoint,
  statusCode,
  onRetry,
}: {
  title?: string;
  message: string;
  endpoint?: string;
  statusCode?: number;
  onRetry: () => void;
}) {
  return (
    <div className="panel-surface animate-fade-up rounded-2xl border-rose-500/25 p-6 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
            {statusCode === 0 ? <ServerCrash className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">{title}</h3>
            <p className="mt-1 text-sm text-slate-300">{message}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono">
              {endpoint && (
                <span className="rounded-md bg-slate-900/90 px-2 py-0.5 border border-slate-800">
                  {endpoint}
                </span>
              )}
              {typeof statusCode === "number" && statusCode > 0 && (
                <span className="rounded-md bg-rose-500/10 px-2 py-0.5 text-rose-300 border border-rose-500/20">
                  HTTP {statusCode}
                </span>
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-4 py-2 text-sm font-medium text-indigo-200 transition hover:bg-indigo-500/25 hover:text-white"
        >
          <RefreshCw className="h-4 w-4" />
          Retry Request
        </button>
      </div>
    </div>
  );
}

export function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="panel-surface rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div className="skeleton-shimmer h-4 w-28 rounded-md" />
              <div className="skeleton-shimmer h-8 w-8 rounded-lg" />
            </div>
            <div className="mt-4 skeleton-shimmer h-8 w-24 rounded-md" />
            <div className="mt-3 flex items-center justify-between">
              <div className="skeleton-shimmer h-3 w-36 rounded-md" />
              <div className="skeleton-shimmer h-7 w-20 rounded-md" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="panel-surface rounded-2xl p-6 xl:col-span-8">
          <div className="flex items-center justify-between">
            <div className="skeleton-shimmer h-5 w-48 rounded-md" />
            <div className="skeleton-shimmer h-8 w-52 rounded-lg" />
          </div>
          <div className="mt-6 skeleton-shimmer h-64 w-full rounded-xl" />
        </div>
        <div className="panel-surface rounded-2xl p-6 xl:col-span-4">
          <div className="skeleton-shimmer h-5 w-40 rounded-md" />
          <div className="mt-6 flex justify-center">
            <div className="skeleton-shimmer h-40 w-40 rounded-full" />
          </div>
          <div className="mt-6 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton-shimmer h-4 w-full rounded-md" />
            ))}
          </div>
        </div>
      </div>

      <div className="panel-surface rounded-2xl p-6">
        <div className="skeleton-shimmer h-5 w-56 rounded-md" />
        <div className="mt-4 skeleton-shimmer h-32 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function PanelGridSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="panel-surface rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div className="skeleton-shimmer h-5 w-40 rounded-md" />
            <div className="skeleton-shimmer h-6 w-20 rounded-full" />
          </div>
          <div className="mt-3 skeleton-shimmer h-4 w-full rounded-md" />
          <div className="mt-2 skeleton-shimmer h-4 w-2/3 rounded-md" />
          <div className="mt-5 skeleton-shimmer h-2 w-full rounded-full" />
          <div className="mt-5 flex justify-between">
            <div className="skeleton-shimmer h-4 w-24 rounded-md" />
            <div className="skeleton-shimmer h-4 w-20 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}
