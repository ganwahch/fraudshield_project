import { useEffect, useState } from "react";
import api from "../../lib/api";
import type { Alert } from "../../types";
import { StateBlock, Badge } from "../../components/ui";
import { dateTime, severityClass, statusClass } from "../../lib/helpers";

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  function load() {
    setLoading(true);
    api
      .get("/alerts", { params: status ? { status } : {} })
      .then((res) => setAlerts(res.data))
      .catch((e) => setError(e.response?.data?.message || "Failed to load"))
      .finally(() => setLoading(false));
  }
  useEffect(load, [status]);

  async function resolve(id: string) {
    await api.patch(`/alerts/${id}`, { status: "resolved" });
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Suspicious Activity Alerts</h1>

      <div className="card space-y-4">
        <select
          className="input max-w-[180px]"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All</option>
          <option value="open">Open</option>
          <option value="resolved">Resolved</option>
        </select>

        <StateBlock
          loading={loading}
          error={error}
          empty={alerts.length === 0}
          emptyText="No alerts."
        >
          <div className="space-y-2">
            {alerts.map((a) => (
              <div
                key={a._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 p-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{a.ruleCode}</span>
                    <Badge className={severityClass(a.severity)}>{a.severity}</Badge>
                    <Badge className={statusClass(a.status)}>{a.status}</Badge>
                  </div>
                  <p className="text-sm text-slate-500">{a.message}</p>
                  <p className="text-xs text-slate-400">
                    {a.user?.name} • {dateTime(a.createdAt)}
                  </p>
                </div>
                {a.status === "open" && (
                  <button className="btn-ghost" onClick={() => resolve(a._id)}>
                    Mark resolved
                  </button>
                )}
              </div>
            ))}
          </div>
        </StateBlock>
      </div>
    </div>
  );
}
