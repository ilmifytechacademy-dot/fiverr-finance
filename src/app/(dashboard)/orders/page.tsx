"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import {
  fmtMoney,
  fmtDate,
  ORDER_STATUSES,
  STATUS_LABEL,
} from "@/lib/format";

interface Order {
  id: number;
  date: string;
  clientName: string;
  profileId: number;
  orderId: string;
  orderValue: number;
  status: string;
  isDemo: boolean;
  profile: { name: string };
}

interface Profile {
  id: number;
  name: string;
}

const emptyForm = {
  id: 0,
  date: new Date().toISOString().slice(0, 10),
  clientName: "",
  profileId: "",
  orderId: "",
  orderValue: "",
  status: "ACTIVE",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [editing, setEditing] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  // filters
  const [fProfile, setFProfile] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fClient, setFClient] = useState("");
  const [fFrom, setFFrom] = useState("");
  const [fTo, setFTo] = useState("");

  const load = useCallback(async () => {
    const [o, p] = await Promise.all([
      fetch("/api/orders").then((r) => r.json()),
      fetch("/api/profiles").then((r) => r.json()),
    ]);
    setOrders(o.orders ?? []);
    setProfiles(p.profiles ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (fProfile && String(o.profileId) !== fProfile) return false;
      if (fStatus && o.status !== fStatus) return false;
      if (fClient && !o.clientName.toLowerCase().includes(fClient.toLowerCase()))
        return false;
      if (fFrom && new Date(o.date) < new Date(fFrom)) return false;
      if (fTo && new Date(o.date) > new Date(fTo + "T23:59:59")) return false;
      return true;
    });
  }, [orders, fProfile, fStatus, fClient, fFrom, fTo]);

  const cancelledCount = orders.filter((o) => o.status === "CANCELLED").length;
  const demoCount = orders.filter((o) => o.isDemo).length;

  const orderValueNum = Number(form.orderValue) || 0;
  const fee = Math.round(orderValueNum * 0.2 * 100) / 100;
  const net = Math.round((orderValueNum - fee) * 100) / 100;

  function resetForm() {
    setForm({ ...emptyForm });
    setEditing(false);
    setShowForm(false);
    setError("");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMsg("");
    const payload = {
      date: form.date,
      clientName: form.clientName,
      profileId: form.profileId,
      orderId: form.orderId,
      orderValue: form.orderValue,
      status: form.status,
    };
    const res = await fetch(editing ? `/api/orders/${form.id}` : "/api/orders", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Failed to save order");
      return;
    }
    setMsg(editing ? "Order updated" : "Order added");
    resetForm();
    load();
  }

  function startEdit(o: Order) {
    setForm({
      id: o.id,
      date: new Date(o.date).toISOString().slice(0, 10),
      clientName: o.clientName,
      profileId: String(o.profileId),
      orderId: o.orderId,
      orderValue: String(o.orderValue),
      status: o.status,
    });
    setEditing(true);
    setShowForm(true);
    setMsg("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(id: number) {
    if (!confirm("Delete this order?")) return;
    const res = await fetch(`/api/orders/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMsg("Order deleted");
      load();
    }
  }

  async function clearDemo() {
    if (!confirm("Remove all demo data?")) return;
    await fetch("/api/demo", { method: "DELETE" });
    setMsg("Demo data removed");
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-brand-900">Orders</h1>
        <div className="flex gap-2">
          {demoCount > 0 && (
            <button onClick={clearDemo} className="btn-danger">
              Remove demo data ({demoCount})
            </button>
          )}
          <button
            onClick={() => (showForm ? resetForm() : setShowForm(true))}
            className="btn-primary"
          >
            {showForm ? "Close" : "+ Add Order"}
          </button>
        </div>
      </div>

      {msg && <div className="card p-3 text-sm text-brand-700">{msg}</div>}

      {showForm && (
        <form onSubmit={onSubmit} className="card p-4 sm:p-6 space-y-4">
          <h2 className="font-semibold text-brand-900">
            {editing ? "Edit Order" : "Add Order"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="label">Date</label>
              <input
                type="date"
                className="input"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Client Name</label>
              <input
                className="input"
                value={form.clientName}
                onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                placeholder="Client name"
                required
              />
            </div>
            <div>
              <label className="label">Profile</label>
              <select
                className="input"
                value={form.profileId}
                onChange={(e) => setForm({ ...form, profileId: e.target.value })}
                required
              >
                <option value="">Select profile</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Order ID</label>
              <input
                className="input"
                value={form.orderId}
                onChange={(e) => setForm({ ...form, orderId: e.target.value })}
                placeholder="e.g. FO1234AB5678"
                required
              />
            </div>
            <div>
              <label className="label">Order Value</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="input"
                value={form.orderValue}
                onChange={(e) => setForm({ ...form, orderValue: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>
            <div>
              <label className="label">Status</label>
              <select
                className="input"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                required
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Fee auto-calc preview */}
          <div className="bg-brand-50 border border-brand-100 rounded-lg p-4 grid grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-[#5b6b65]">Fiverr Fee (20%)</div>
              <div className="num text-red-600 text-lg">-{fmtMoney(fee)}</div>
            </div>
            <div>
              <div className="text-[#5b6b65]">Net Earnings</div>
              <div className="num text-brand-600 text-lg">{fmtMoney(net)}</div>
            </div>
            <div className="text-xs text-[#5b6b65] self-end">
              Auto-calculated from Order Value. Cancelled orders are excluded
              from all totals.
            </div>
          </div>

          {error && <div className="text-sm text-red-600">{error}</div>}

          <div className="flex gap-2">
            <button type="submit" className="btn-primary">
              {editing ? "Save Changes" : "Add Order"}
            </button>
            <button type="button" onClick={resetForm} className="btn-ghost">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="card p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div>
          <label className="label">Profile</label>
          <select className="input" value={fProfile} onChange={(e) => setFProfile(e.target.value)}>
            <option value="">All</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Status</label>
          <select className="input" value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
            <option value="">All</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Client</label>
          <input
            className="input"
            value={fClient}
            onChange={(e) => setFClient(e.target.value)}
            placeholder="Search client"
          />
        </div>
        <div>
          <label className="label">From</label>
          <input type="date" className="input" value={fFrom} onChange={(e) => setFFrom(e.target.value)} />
        </div>
        <div>
          <label className="label">To</label>
          <input type="date" className="input" value={fTo} onChange={(e) => setFTo(e.target.value)} />
        </div>
      </div>

      {/* Table */}
      <div className="card p-4 sm:p-6">
        <div className="flex items-center justify-between mb-3 text-sm text-[#5b6b65]">
          <span>
            Showing {filtered.length} of {orders.length} orders
          </span>
          <span>Cancelled: {cancelledCount} (excluded from totals)</span>
        </div>
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[#5b6b65] border-b border-[#e3e8e6]">
                <th className="py-2 pr-3 font-medium">Date</th>
                <th className="py-2 pr-3 font-medium">Client</th>
                <th className="py-2 pr-3 font-medium">Profile</th>
                <th className="py-2 pr-3 font-medium">Order ID</th>
                <th className="py-2 pr-3 font-medium text-right">Value</th>
                <th className="py-2 pr-3 font-medium text-right">Net</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-4 text-center text-[#5b6b65]">
                    No orders match.
                  </td>
                </tr>
              )}
              {filtered.map((o) => {
                const cancelled = o.status === "CANCELLED";
                const netO = cancelled ? 0 : Math.round(o.orderValue * 0.8 * 100) / 100;
                return (
                  <tr key={o.id} className={`border-b border-[#e3e8e6] last:border-0 ${cancelled ? "opacity-60" : ""}`}>
                    <td className="py-2 pr-3">{fmtDate(o.date)}</td>
                    <td className="py-2 pr-3">
                      {o.clientName}
                      {o.isDemo && (
                        <span className="ml-1 badge bg-gray-100 text-gray-600 border border-gray-200">
                          Demo
                        </span>
                      )}
                    </td>
                    <td className="py-2 pr-3">{o.profile?.name}</td>
                    <td className="py-2 pr-3 font-mono text-xs">{o.orderId}</td>
                    <td className="py-2 pr-3 text-right num">{fmtMoney(o.orderValue)}</td>
                    <td className="py-2 pr-3 text-right num text-brand-600">
                      {fmtMoney(netO)}
                    </td>
                    <td className="py-2">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="py-2 text-right whitespace-nowrap">
                      <button onClick={() => startEdit(o)} className="text-brand-700 hover:underline mr-3">
                        Edit
                      </button>
                      <button onClick={() => remove(o.id)} className="text-red-600 hover:underline">
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
