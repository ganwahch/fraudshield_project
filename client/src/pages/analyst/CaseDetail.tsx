import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../../lib/api";
import type { InvestigationCase } from "../../types";
import { StateBlock, Badge } from "../../components/ui";
import {
  money,
  dateTime,
  severityClass,
  statusClass,
  prettyLabel,
} from "../../lib/helpers";

export default function CaseDetail() {
  const { id } = useParams();
  const [c, setC] = useState<InvestigationCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    api
      .get(`/cases/${id}`)
      .then((res) => setC(res.data))
      .catch((e) => setError(e.response?.data?.message || "Failed to load"))
      .finally(() => setLoading(false));
  }
  useEffect(load, [id]);

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    setSaving(true);
    try {
      const res = await api.post(`/cases/${id}/notes`, { text: note });
      setC(res.data);
      setNote("");
    } finally {
      setSaving(false);
    }
  }

  async function update(payload: Record<string, string>) {
    const res = await api.patch(`/cases/${id}`, payload);
    setC(res.data);
  }

  return (
    <div className="space-y-6">
      <Link to="/analyst/cases" className="text-sm text-brand-600">
        ← Back to queue
      </Link>

      <StateBlock loading={loading} error={error}>
        {c && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-bold">{c.caseNumber}</h1>
              <div className="flex gap-2">
                <Badge className={severityClass(c.priority)}>{c.priority} priority</Badge>
                <Badge className={statusClass(c.status)}>{prettyLabel(c.status)}</Badge>
                <Badge className={statusClass(c.outcome)}>{c.outcome}</Badge>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {/* Left: transaction + alerts + notes */}
              <div className="space-y-6 lg:col-span-2">
                <div className="card">
                  <h2 className="mb-3 font-semibold">Flagged transaction</h2>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <Info label="Customer" value={c.customer?.name} />
                    <Info label="Email" value={c.customer?.email} />
                    <Info label="Amount" value={money(c.transaction?.amount)} />
                    <Info label="Risk score" value={String(c.transaction?.riskScore)} />
                    <Info label="Type" value={prettyLabel(c.transaction?.type || "")} />
                    <Info label="When" value={dateTime(c.transaction?.createdAt || "")} />
                  </div>
                </div>

                <div className="card">
                  <h2 className="mb-3 font-semibold">
                    Triggered rules ({c.alerts.length})
                  </h2>
                  <div className="space-y-2">
                    {c.alerts.map((a) => (
                      <div
                        key={a._id}
                        className="flex items-start justify-between rounded-lg bg-slate-50 p-3"
                      >
                        <div>
                          <p className="text-sm font-medium">{a.ruleCode}</p>
                          <p className="text-xs text-slate-500">{a.message}</p>
                        </div>
                        <Badge className={severityClass(a.severity)}>{a.severity}</Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card">
                  <h2 className="mb-3 font-semibold">Investigation notes</h2>
                  <div className="space-y-3">
                    {c.notes.length === 0 && (
                      <p className="text-sm text-slate-400">No notes yet.</p>
                    )}
                    {c.notes.map((n) => (
                      <div key={n._id} className="rounded-lg border border-slate-100 p-3">
                        <div className="flex justify-between text-xs text-slate-400">
                          <span className="font-semibold text-slate-600">
                            {n.authorName}
                          </span>
                          <span>{dateTime(n.createdAt)}</span>
                        </div>
                        <p className="mt-1 text-sm">{n.text}</p>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={addNote} className="mt-4 space-y-2">
                    <textarea
                      className="input"
                      rows={3}
                      placeholder="Add an investigation note..."
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                    <button className="btn-primary" disabled={saving}>
                      {saving ? "Saving..." : "Add note"}
                    </button>
                  </form>
                </div>
              </div>

              {/* Right: decision panel */}
              <div className="space-y-6">
                <div className="card">
                  <h2 className="mb-3 font-semibold">Record decision</h2>

                  <p className="label">Outcome</p>
                  <div className="mb-4 flex gap-2">
                    <button
                      onClick={() => update({ outcome: "fraud", status: "resolved" })}
                      className="btn bg-red-600 text-white hover:bg-red-700 flex-1"
                    >
                      🚫 Fraud
                    </button>
                    <button
                      onClick={() =>
                        update({ outcome: "legitimate", status: "resolved" })
                      }
                      className="btn bg-green-600 text-white hover:bg-green-700 flex-1"
                    >
                      ✅ Legit
                    </button>
                  </div>

                  <p className="label">Status</p>
                  <select
                    className="input"
                    value={c.status}
                    onChange={(e) => update({ status: e.target.value })}
                  >
                    <option value="open">Open</option>
                    <option value="in_review">In review</option>
                    <option value="resolved">Resolved</option>
                  </select>

                  <p className="label mt-4">Priority</p>
                  <select
                    className="input"
                    value={c.priority}
                    onChange={(e) => update({ priority: e.target.value })}
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div className="card text-sm">
                  <p className="text-slate-500">Assigned analyst</p>
                  <p className="font-semibold">
                    {c.assignedAnalyst?.name || "Unassigned"}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </StateBlock>
    </div>
  );
}

function Info({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="font-medium">{value || "-"}</p>
    </div>
  );
}
