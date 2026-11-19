// Small formatting + style helpers used across pages.

export function money(n: number, currency = "PKR") {
  return `${currency} ${Number(n || 0).toLocaleString()}`;
}

export function dateTime(d: string) {
  return new Date(d).toLocaleString();
}

export function severityClass(sev: string) {
  return (
    {
      high: "bg-red-100 text-red-700",
      medium: "bg-amber-100 text-amber-700",
      low: "bg-slate-100 text-slate-600",
    }[sev] || "bg-slate-100 text-slate-600"
  );
}

export function statusClass(status: string) {
  return (
    {
      open: "bg-blue-100 text-blue-700",
      in_review: "bg-amber-100 text-amber-700",
      resolved: "bg-green-100 text-green-700",
      completed: "bg-green-100 text-green-700",
      flagged: "bg-red-100 text-red-700",
      active: "bg-green-100 text-green-700",
      frozen: "bg-red-100 text-red-700",
      pending: "bg-slate-100 text-slate-600",
      fraud: "bg-red-100 text-red-700",
      legitimate: "bg-green-100 text-green-700",
    }[status] || "bg-slate-100 text-slate-600"
  );
}

export function prettyLabel(s: string) {
  return s.replace(/_/g, " ");
}
