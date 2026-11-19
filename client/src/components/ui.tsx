import type { ReactNode } from "react";

/** A KPI stat card for dashboards. */
export function StatCard({
  label,
  value,
  sub,
  accent = "text-slate-800",
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  accent?: string;
}) {
  return (
    <div className="card">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${accent}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

/** Colored pill. */
export function Badge({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`badge ${className}`}>{children}</span>;
}

/** Simple loading spinner. */
export function Spinner() {
  return (
    <div className="flex justify-center py-10">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
    </div>
  );
}

/** Handles the three common states: loading / error / empty. */
export function StateBlock({
  loading,
  error,
  empty,
  emptyText = "No data found.",
  children,
}: {
  loading: boolean;
  error?: string | null;
  empty?: boolean;
  emptyText?: string;
  children: ReactNode;
}) {
  if (loading) return <Spinner />;
  if (error)
    return (
      <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600 border border-red-100">
        {error}
      </div>
    );
  if (empty)
    return (
      <div className="rounded-lg bg-slate-50 p-8 text-center text-sm text-slate-400 border border-dashed border-slate-200">
        {emptyText}
      </div>
    );
  return <>{children}</>;
}

/** Pagination controls. */
export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (p: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-3 text-sm">
      <button
        className="btn-ghost"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        ← Prev
      </button>
      <span className="text-slate-500">
        Page {page} of {pages}
      </span>
      <button
        className="btn-ghost"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        Next →
      </button>
    </div>
  );
}
