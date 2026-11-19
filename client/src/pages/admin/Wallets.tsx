import { useEffect, useState } from "react";
import api from "../../lib/api";
import type { Wallet, User } from "../../types";
import { StateBlock, Badge } from "../../components/ui";
import { money, statusClass } from "../../lib/helpers";

type WalletWithUser = Wallet & { user: User };

export default function Wallets() {
  const [wallets, setWallets] = useState<WalletWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function load() {
    setLoading(true);
    api
      .get("/wallet")
      .then((res) => setWallets(res.data))
      .catch((e) => setError(e.response?.data?.message || "Failed to load"))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function toggle(w: WalletWithUser) {
    const next = w.status === "active" ? "frozen" : "active";
    await api.patch(`/wallet/${w._id}/status`, { status: next });
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Wallets</h1>

      <div className="card">
        <StateBlock
          loading={loading}
          error={error}
          empty={wallets.length === 0}
          emptyText="No wallets found."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-400">
                  <th className="py-2 pr-3">Owner</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3 text-right">Balance</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {wallets.map((w) => (
                  <tr key={w._id} className="border-b border-slate-50">
                    <td className="py-2.5 pr-3 font-medium">{w.user?.name}</td>
                    <td className="py-2.5 pr-3 text-slate-500">{w.user?.email}</td>
                    <td className="py-2.5 pr-3 text-right font-semibold">
                      {money(w.balance, w.currency)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge className={statusClass(w.status)}>{w.status}</Badge>
                    </td>
                    <td className="py-2.5">
                      <button
                        onClick={() => toggle(w)}
                        className={`btn text-xs ${
                          w.status === "active"
                            ? "bg-red-600 text-white hover:bg-red-700"
                            : "bg-green-600 text-white hover:bg-green-700"
                        }`}
                      >
                        {w.status === "active" ? "Freeze" : "Unfreeze"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </StateBlock>
      </div>
    </div>
  );
}
