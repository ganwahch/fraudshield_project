import { useEffect, useState } from "react";
import api from "../../lib/api";
import { money } from "../../lib/helpers";

export default function Transfer() {
  const [balance, setBalance] = useState<number | null>(null);
  const [form, setForm] = useState({ toEmail: "", amount: "", description: "" });
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [depositAmt, setDepositAmt] = useState("");

  function loadWallet() {
    api.get("/wallet/me").then((res) => setBalance(res.data.balance));
  }
  useEffect(loadWallet, []);

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const res = await api.post("/transfers", {
        toEmail: form.toEmail,
        amount: Number(form.amount),
        description: form.description,
      });
      setResult(res.data);
      setForm({ toEmail: "", amount: "", description: "" });
      loadWallet();
    } catch (err: any) {
      const data = err.response?.data;
      setError(data?.errors?.[0]?.msg || data?.message || "Transfer failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleDeposit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post("/wallet/deposit", { amount: Number(depositAmt) });
      setDepositAmt("");
      loadWallet();
    } catch (err: any) {
      setError(err.response?.data?.message || "Deposit failed");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Send Money</h1>

      <div className="card bg-brand-600 text-white">
        <p className="text-sm opacity-80">Available balance (simulated funds)</p>
        <p className="text-3xl font-bold">
          {balance === null ? "..." : money(balance)}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Transfer form */}
        <form onSubmit={handleTransfer} className="card space-y-4">
          <h2 className="font-semibold">New transfer</h2>

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>
          )}
          {result && (
            <div
              className={`rounded-lg p-3 text-sm ${
                result.flagged
                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                  : "bg-green-50 text-green-700"
              }`}
            >
              <p className="font-semibold">{result.message}</p>
              {result.flagged && (
                <ul className="mt-1 list-disc pl-4 text-xs">
                  {result.flags.map((f: any, i: number) => (
                    <li key={i}>{f.message}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div>
            <label className="label">Recipient email</label>
            <input
              className="input"
              type="email"
              value={form.toEmail}
              onChange={(e) => setForm({ ...form, toEmail: e.target.value })}
              placeholder="bob@fraudshield.com"
              required
            />
          </div>
          <div>
            <label className="label">Amount</label>
            <input
              className="input"
              type="number"
              min={1}
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="e.g. 500"
              required
            />
            <p className="mt-1 text-xs text-slate-400">
              Tip: transfers ≥ 50,000 get flagged for review.
            </p>
          </div>
          <div>
            <label className="label">Note (optional)</label>
            <input
              className="input"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What is this for?"
            />
          </div>

          <button className="btn-primary w-full" disabled={loading}>
            {loading ? "Sending..." : "Send money"}
          </button>
        </form>

        {/* Deposit (simulated top-up) */}
        <form onSubmit={handleDeposit} className="card space-y-4 self-start">
          <h2 className="font-semibold">Add funds (simulated)</h2>
          <p className="text-sm text-slate-500">
            Top up your wallet to try transfers. No real money is involved.
          </p>
          <div>
            <label className="label">Amount</label>
            <input
              className="input"
              type="number"
              min={1}
              value={depositAmt}
              onChange={(e) => setDepositAmt(e.target.value)}
              placeholder="e.g. 10000"
              required
            />
          </div>
          <button className="btn-ghost w-full">Deposit</button>
        </form>
      </div>
    </div>
  );
}
