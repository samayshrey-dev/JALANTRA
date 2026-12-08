import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorState({ message = 'Something went wrong loading this view.', onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-lg border border-rose-400/30 bg-rose-500/10 px-6 py-8 text-center"
    >
      <AlertTriangle className="h-7 w-7 text-rose-400" aria-hidden="true" />
      <h3 className="mt-2.5 text-sm font-medium text-rose-100">Unable to load data</h3>
      <p className="mt-1 max-w-md text-xs text-rose-200">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-[#081529] px-3.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
