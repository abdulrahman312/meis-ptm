import {AlertCircle, RefreshCw} from 'lucide-react';

interface LoadingStateProps {
  error: string | null;
  onRetry: () => void;
}

export function LoadingState({error, onRetry}: LoadingStateProps) {
  if (error) {
    return (
      <section className="mx-auto mt-6 w-full max-w-2xl px-4 sm:px-6">
        <div
          role="alert"
          className="meis-glass-strong rounded-3xl p-6 text-center sm:p-8"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Couldn&apos;t Load Teacher Directory
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            {error} Please check your internet connection and try again.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#10069F] to-[#1D4ED8] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-[#10069F]/20 transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10069F]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry Connection</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-busy="true"
      aria-label="Loading meeting directory"
      className="mx-auto mt-6 w-full max-w-2xl px-4 sm:px-6"
    >
      <div className="meis-glass-strong rounded-3xl p-5 sm:p-7">
        <div className="h-6 w-52 animate-pulse rounded-lg bg-slate-200/80" />
        <div className="mt-2 h-4 w-72 max-w-full animate-pulse rounded-md bg-slate-200/60" />

        <div className="mt-5 grid grid-cols-5 gap-2.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-12 animate-pulse rounded-2xl bg-slate-200/70"
            />
          ))}
        </div>

        <div className="mt-6 space-y-4">
          <div className="rounded-2xl border border-slate-200/70 bg-white/60 p-4">
            <div className="h-4 w-24 animate-pulse rounded bg-slate-200/80" />
            <div className="mt-3 h-12 w-full animate-pulse rounded-xl bg-slate-200/70" />
            <div className="mt-3 h-11 w-full animate-pulse rounded-xl bg-slate-200/55" />
          </div>
        </div>

        <div className="mt-6 h-13 w-full animate-pulse rounded-2xl bg-[#10069F]/15" />
      </div>
    </section>
  );
}
