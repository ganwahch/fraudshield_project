import { useEffect, useState } from "react";
import api from "../../lib/api";
import { StateBlock, Badge } from "../../components/ui";
import { dateTime } from "../../lib/helpers";

interface Log {
  _id: string;
  actorName: string;
  action: string;
  details: string;
  createdAt: string;
}

export default function Audit() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get("/users/audit-logs")
      .then((res) => setLogs(res.data))
      .catch((e) => setError(e.response?.data?.message || "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Audit Log</h1>
      <p className="text-sm text-slate-500">
        Permanent trail of important actions across the system.
      </p>

      <div className="card">
        <StateBlock
          loading={loading}
          error={error}
          empty={logs.length === 0}
          emptyText="No audit entries."
        >
          <div className="divide-y divide-slate-100">
            {logs.map((l) => (
              <div key={l._id} className="flex items-center justify-between py-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-slate-100 text-slate-600">{l.action}</Badge>
                    <span className="text-sm font-medium">{l.actorName}</span>
                  </div>
                  <p className="text-xs text-slate-500">{l.details}</p>
                </div>
                <span className="text-xs text-slate-400">{dateTime(l.createdAt)}</span>
              </div>
            ))}
          </div>
        </StateBlock>
      </div>
    </div>
  );
}
