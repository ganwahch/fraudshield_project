import { useEffect, useState } from "react";
import api from "../../lib/api";
import type { Paginated, User } from "../../types";
import { StateBlock, Badge, Pagination } from "../../components/ui";
import { dateTime, statusClass } from "../../lib/helpers";

export default function Users() {
  const [data, setData] = useState<Paginated<User> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");

  function load() {
    setLoading(true);
    const params: any = { page, limit: 10 };
    if (q) params.q = q;
    if (role) params.role = role;
    api
      .get("/users", { params })
      .then((res) => setData(res.data))
      .catch((e) => setError(e.response?.data?.message || "Failed to load"))
      .finally(() => setLoading(false));
  }
  useEffect(load, [page, q, role]);

  async function toggle(u: User) {
    const next = u.status === "active" ? "frozen" : "active";
    await api.patch(`/users/${u._id}/status`, { status: next });
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Users</h1>

      <div className="card space-y-4">
        <div className="flex flex-wrap gap-3">
          <input
            className="input max-w-xs"
            placeholder="Search name / email..."
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
          />
          <select
            className="input max-w-[180px]"
            value={role}
            onChange={(e) => {
              setPage(1);
              setRole(e.target.value);
            }}
          >
            <option value="">All roles</option>
            <option value="customer">Customer</option>
            <option value="analyst">Analyst</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <StateBlock
          loading={loading}
          error={error}
          empty={data?.items.length === 0}
          emptyText="No users found."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-400">
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Joined</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((u) => (
                  <tr key={u._id} className="border-b border-slate-50">
                    <td className="py-2.5 pr-3 font-medium">{u.name}</td>
                    <td className="py-2.5 pr-3 text-slate-500">{u.email}</td>
                    <td className="py-2.5 pr-3 capitalize">{u.role}</td>
                    <td className="py-2.5 pr-3">
                      <Badge className={statusClass(u.status)}>{u.status}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-500">{dateTime(u.createdAt)}</td>
                    <td className="py-2.5">
                      {u.role !== "admin" && (
                        <button
                          onClick={() => toggle(u)}
                          className={`btn text-xs ${
                            u.status === "active"
                              ? "bg-red-600 text-white hover:bg-red-700"
                              : "bg-green-600 text-white hover:bg-green-700"
                          }`}
                        >
                          {u.status === "active" ? "Freeze" : "Unfreeze"}
                        </button>
                      )}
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
