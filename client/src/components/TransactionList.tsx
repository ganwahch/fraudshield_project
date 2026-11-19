import { useEffect, useState } from "react";
import api from "../lib/api";
import type { Paginated, Transaction } from "../types";
import { StateBlock, Badge, Pagination } from "./ui";
import { money, dateTime, statusClass, prettyLabel } from "../lib/helpers";

/**
 * Reusable transaction table with search, type filter, flagged filter
 * and pagination. Used by both the customer ledger (/transactions/me)
 * and the analyst view (/transactions).
 */
export default function TransactionList({
  endpoint,
  showOwner = false,
}: {
  endpoint: string;
  showOwner?: boolean;
}) {
  const [data, setData] = useState<Paginated<Transaction> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);

  useEffect(() => {
    setLoading(true);
    const params: any = { page, limit: 10 };
    if (q) params.q = q;
    if (type) params.type = type;
    if (flaggedOnly) params.flagged = "true";

    api
      .get(endpoint, { params })
      .then((res) => setData(res.data))
      .catch((e) => setError(e.response?.data?.message || "Failed to load"))
      .finally(() => setLoading(false));
  }, [endpoint, page, q, type, flaggedOnly]);

  return (
    <div className="card space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="input max-w-xs"
          placeholder="Search note / name..."
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
        />
        <select
          className="input max-w-[180px]"
          value={type}
          onChange={(e) => {
            setPage(1);
            setType(e.target.value);
          }}
        >
          <option value="">All types</option>
          <option value="deposit">Deposit</option>
          <option value="transfer_out">Transfer out</option>
          <option value="transfer_in">Transfer in</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={flaggedOnly}
            onChange={(e) => {
              setPage(1);
              setFlaggedOnly(e.target.checked);
            }}
          />
          Flagged only
        </label>
      </div>

      <StateBlock
        loading={loading}
        error={error}
        empty={data?.items.length === 0}
        emptyText="No transactions match your filters."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-400">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Type</th>
                {showOwner && <th className="py-2 pr-3">Owner</th>}
                <th className="py-2 pr-3">Counterparty</th>
                <th className="py-2 pr-3">Note</th>
                <th className="py-2 pr-3 text-right">Amount</th>
                <th className="py-2 pr-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((t) => (
                <tr key={t._id} className="border-b border-slate-50">
                  <td className="py-2.5 pr-3 text-slate-500">{dateTime(t.createdAt)}</td>
                  <td className="py-2.5 pr-3">{prettyLabel(t.type)}</td>
                  {showOwner && (
                    <td className="py-2.5 pr-3">
                      {typeof t.owner === "object" ? t.owner.name : "-"}
                    </td>
                  )}
                  <td className="py-2.5 pr-3">{t.counterpartyName || "-"}</td>
                  <td className="py-2.5 pr-3 text-slate-500">{t.description || "-"}</td>
                  <td
                    className={`py-2.5 pr-3 text-right font-semibold ${
                      t.type === "transfer_out" ? "text-red-600" : "text-green-600"
                    }`}
                  >
                    {t.type === "transfer_out" ? "-" : "+"}
                    {money(t.amount)}
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge className={statusClass(t.status)}>{t.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {data && (
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        )}
      </StateBlock>
    </div>
  );
}
