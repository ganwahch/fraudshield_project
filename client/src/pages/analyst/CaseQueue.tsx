import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import type { InvestigationCase, Paginated } from "../../types";
import { StateBlock, Badge, Pagination } from "../../components/ui";
import { money, dateTime, severityClass, statusClass, prettyLabel } from "../../lib/helpers";

export default function CaseQueue() {
  const [data, setData] = useState<Paginated<InvestigationCase> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");

  useEffect(() => {
    setLoading(true);
    const params: any = { page, limit: 10 };
    if (status) params.status = status;
    if (priority) params.priority = priority;
    api
      .get("/cases", { params })
      .then((res) => setData(res.data))
      .catch((e) => setError(e.response?.data?.message || "Failed to load"))
      .finally(() => setLoading(false));
  }, [page, status, priority]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Investigation Queue</h1>

      <div className="card space-y-4">
        <div className="flex flex-wrap gap-3">
          <select
            className="input max-w-[180px]"
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
          >
            <option value="">All status</option>
            <option value="open">Open</option>
            <option value="in_review">In review</option>
            <option value="resolved">Resolved</option>
          </select>
          <select
            className="input max-w-[180px]"
            value={priority}
            onChange={(e) => {
              setPage(1);
              setPriority(e.target.value);
            }}
          >
            <option value="">All priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <StateBlock
          loading={loading}
          error={error}
          empty={data?.items.length === 0}
          emptyText="No cases match your filters."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-400">
                  <th className="py-2 pr-3">Case</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3 text-right">Amount</th>
                  <th className="py-2 pr-3">Priority</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Outcome</th>
                  <th className="py-2 pr-3">Created</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((c) => (
                  <tr key={c._id} className="border-b border-slate-50">
                    <td className="py-2.5 pr-3 font-medium">{c.caseNumber}</td>
                    <td className="py-2.5 pr-3">{c.customer?.name}</td>
                    <td className="py-2.5 pr-3 text-right">
                      {money(c.transaction?.amount)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge className={severityClass(c.priority)}>{c.priority}</Badge>
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge className={statusClass(c.status)}>
                        {prettyLabel(c.status)}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge className={statusClass(c.outcome)}>{c.outcome}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-500">{dateTime(c.createdAt)}</td>
                    <td className="py-2.5">
                      <Link
                        to={`/analyst/cases/${c._id}`}
                        className="font-semibold text-brand-600"
                      >
                        Review →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
        </StateBlock>
      </div>
    </div>
  );
}
