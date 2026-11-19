import { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import api from "../../lib/api";
import { StatCard, StateBlock, Badge } from "../../components/ui";
import { money, dateTime, prettyLabel } from "../../lib/helpers";

interface Data {
  balance: number;
  currency: string;
  totalSent: number;
  totalReceived: number;
  transactionCount: number;
  flaggedCount: number;
  spendingChart: { date: string; total: number }[];
  recent: any[];
}

export default function CustomerDashboard() {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get("/dashboard/customer")
      .then((res) => setData(res.data))
      .catch((e) => setError(e.response?.data?.message || "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Wallet</h1>

      <StateBlock loading={loading} error={error}>
        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Balance"
                value={money(data.balance, data.currency)}
                accent="text-brand-600"
              />
              <StatCard label="Total Sent" value={money(data.totalSent)} />
              <StatCard label="Total Received" value={money(data.totalReceived)} />
              <StatCard
                label="Flagged"
                value={data.flaggedCount}
                sub={`${data.transactionCount} total transactions`}
                accent={data.flaggedCount ? "text-red-600" : "text-slate-800"}
              />
            </div>

            <div className="card">
              <h2 className="mb-4 font-semibold">Spending — last 7 days</h2>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={data.spendingChart}>
                  <defs>
                    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" fontSize={11} tickFormatter={(d) => d.slice(5)} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="#2563eb"
                    fill="url(#g)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <h2 className="mb-3 font-semibold">Recent activity</h2>
              <StateBlock
                loading={false}
                empty={data.recent.length === 0}
                emptyText="No transactions yet. Try sending money!"
              >
                <div className="divide-y divide-slate-100">
                  {data.recent.map((t) => (
                    <div key={t._id} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="text-sm font-medium">
                          {prettyLabel(t.type)}{" "}
                          {t.counterpartyName ? `• ${t.counterpartyName}` : ""}
                        </p>
                        <p className="text-xs text-slate-400">{dateTime(t.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {t.flagged && (
                          <Badge className="bg-red-100 text-red-700">flagged</Badge>
                        )}
                        <span
                          className={`font-semibold ${
                            t.type === "transfer_out" ? "text-red-600" : "text-green-600"
                          }`}
                        >
                          {t.type === "transfer_out" ? "-" : "+"}
                          {money(t.amount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </StateBlock>
            </div>
          </>
        )}
      </StateBlock>
    </div>
  );
}
