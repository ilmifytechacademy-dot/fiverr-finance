"use client";

import { useCallback, useEffect, useState } from "react";
import { fmtMoney, fmtDate } from "@/lib/format";

interface Withdrawal {
  id: number;
  date: string;
  amount: number;
  method: string;
  isDemo: boolean;
}

const emptyForm = {
  id: 0,
  date: new Date().toISOString().slice(0, 10),
  amount: "",
  method: "",
};

export default function WithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [editing, setEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const r = await fetch("/api/withdrawals").then((r) => r.json());
    setWithdrawals(r.withdrawals ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const total = withdrawals.reduce((s, w) => s + w.amount, 0);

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
      amount: form.amount,
      method: form.method,
    };
    const res = await fetch(
      editing ? `/api/withdrawals/${form.id}` : "/api/withdrawals",
      {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Failed to save withdrawal");
      return;
    }
    setMsg(editing ? "Withdrawal updated" : "Withdrawal added");
    resetForm();
    load();
  }

  function startEdit(w: Withdrawal) {
    setForm({
      id: w.id,
      date: new Date(w.date).toISOString().slice(0, 10),
      amount: String(w.amount),
      method: w.method,
    });
    setEditing(true);
    setShowForm(true);
    setMsg("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(id: number) {
    if (!confirm("Delete this withdrawal?")) return;
    const res = await fetch(`/api/withdrawals/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMsg("Withdrawal deleted");
      load();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-brand-900">Withdrawals</h1>
        <button
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
          className="btn-primary"
        >
          {showForm ? "Close" : "+ Add Withdrawal"}
        </button>
      </div>

      {msg && <div className="card p-3 text-sm text-brand-700">{msg}</div>}

      {showForm && (
        <form onSubmit={onSubmit} className="card p-4 sm:p-6 space-y-4">
          <h2 className="font-semibold text-brand-900">
            {editing ? "Edit Withdrawal" : "Add Withdrawal"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              <label className="label">Amount</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="input"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Method</label>
              <input
                className="input"
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value })}
                placeholder="e.g. Payoneer, Bank, PayPal"
                required
              />
            </div>
          </div>
          <div className="text-xs text-[#5b6b65]">
            Withdrawals subtract from Available Balance.
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">
              {editing ? "Save Changes" : "Add Withdrawal"}
            </button>
            <button type="button" onClick={resetForm} className="btn-ghost">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="card p-4 sm:p-6">
        <div className="flex items-center justify-between mb-3 text-sm text-[#5b6b65]">
          <span>{withdrawals.length} withdrawal(s)</span>
          <span>
            Total withdrawn:{" "}
            <span className="num text-red-600">{fmtMoney(total)}</span>
          </span>
        </div>
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[#5b6b65] border-b border-[#e3e8e6]">
                <th className="py-2 pr-3 font-medium">Date</th>
                <th className="py-2 pr-3 font-medium">Method</th>
                <th className="py-2 pr-3 font-medium text-right">Amount</th>
                <th className="py-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {withdrawals.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-[#5b6b65]">
                    No withdrawals yet.
                  </td>
                </tr>
              )}
              {withdrawals.map((w) => (
                <tr key={w.id} className="border-b border-[#e3e8e6] last:border-0">
                  <td className="py-2 pr-3">{fmtDate(w.date)}</td>
                  <td className="py-2 pr-3">{w.method}</td>
                  <td className="py-2 pr-3 text-right num text-red-600">
                    {fmtMoney(w.amount)}
                  </td>
                  <td className="py-2 text-right whitespace-nowrap">
                    <button onClick={() => startEdit(w)} className="text-brand-700 hover:underline mr-3">
                      Edit
                    </button>
                    <button onClick={() => remove(w.id)} className="text-red-600 hover:underline">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
