import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import api from "../../lib/api";
import { StatCard, StateBlock, Badge } from "../../components/ui";
import { money, severityClass } from "../../lib/helpers";

export default function AnalystDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get("/dashboard/analyst")
      .then((res) => setData(res.data))
      .catch((e) => setError(e.response?.data?.message || "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Analyst Dashboard</h1>

      <StateBlock loading={loading} error={error}>
        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Open Cases" value={data.openCases} accent="text-blue-600" />
              <StatCard label="In Review" value={data.inReview} accent="text-amber-600" />
              <StatCard label="Resolved" value={data.resolved} accent="text-green-600" />
              <StatCard label="Open Alerts" value={data.openAlerts} accent="text-red-600" />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card">
                <h2 className="mb-4 font-semibold">Cases by priority</h2>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data.priorityChart}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="priority" fontSize={12} />
                    <YAxis fontSize={12} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="card">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-semibold">Top of the queue</h2>
                  <Link to="/analyst/cases" className="text-sm text-brand-600">
                    View all →
                  </Link>
                </div>
                <StateBlock
                  loading={false}
                  empty={data.queue.length === 0}
                  emptyText="Queue is clear! 🎉"
                >
                  <div className="divide-y divide-slate-100">
                    {data.queue.map((c: any) => (
                      <Link
                        to={`/analyst/cases/${c._id}`}
                        key={c._id}
                        className="flex items-center justify-between py-2.5 hover:bg-slate-50"
                      >
                        <div>
                          <p className="text-sm font-medium">{c.caseNumber}</p>
                          <p className="text-xs text-slate-400">
                            {c.customer?.name} • {money(c.transaction?.amount)}
                          </p>
                        </div>
                        <Badge className={severityClass(c.priority)}>{c.priority}</Badge>
                      </Link>
                    ))}
                  </div>
                </StateBlock>
              </div>
            </div>
          </>
        )}
      </StateBlock>
    </div>
  );
}
