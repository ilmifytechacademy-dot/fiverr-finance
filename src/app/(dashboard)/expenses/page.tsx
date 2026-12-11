"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fmtMoney, fmtDate, EXPENSE_CATEGORIES } from "@/lib/format";

interface Expense {
  id: number;
  date: string;
  category: string;
  description: string;
  amount: number;
  profileId: number;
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
  category: "Other",
  description: "",
  amount: "",
  profileId: "",
};

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [editing, setEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [fProfile, setFProfile] = useState("");
  const [fCategory, setFCategory] = useState("");

  const load = useCallback(async () => {
    const [e, p] = await Promise.all([
      fetch("/api/expenses").then((r) => r.json()),
      fetch("/api/profiles").then((r) => r.json()),
    ]);
    setExpenses(e.expenses ?? []);
    setProfiles(p.profiles ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      expenses.filter((e) => {
        if (fProfile && String(e.profileId) !== fProfile) return false;
        if (fCategory && e.category !== fCategory) return false;
        return true;
      }),
    [expenses, fProfile, fCategory]
  );

  const total = filtered.reduce((s, e) => s + e.amount, 0);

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
      category: form.category,
      description: form.description,
      amount: form.amount,
      profileId: form.profileId,
    };
    const res = await fetch(editing ? `/api/expenses/${form.id}` : "/api/expenses", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Failed to save expense");
      return;
    }
    setMsg(editing ? "Expense updated" : "Expense added");
    resetForm();
    load();
  }

  function startEdit(x: Expense) {
    setForm({
      id: x.id,
      date: new Date(x.date).toISOString().slice(0, 10),
      category: x.category,
      description: x.description,
      amount: String(x.amount),
      profileId: String(x.profileId),
    });
    setEditing(true);
    setShowForm(true);
    setMsg("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(id: number) {
    if (!confirm("Delete this expense?")) return;
    const res = await fetch(`/api/expenses/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMsg("Expense deleted");
      load();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-brand-900">Expenses</h1>
        <button
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
          className="btn-primary"
        >
          {showForm ? "Close" : "+ Add Expense"}
        </button>
      </div>

      {msg && <div className="card p-3 text-sm text-brand-700">{msg}</div>}

      {showForm && (
        <form onSubmit={onSubmit} className="card p-4 sm:p-6 space-y-4">
          <h2 className="font-semibold text-brand-900">
            {editing ? "Edit Expense" : "Add Expense"}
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
              <label className="label">Category</label>
              <select
                className="input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                required
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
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
            <div className="sm:col-span-2">
              <label className="label">Description</label>
              <input
                className="input"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional note"
              />
            </div>
          </div>
          <div className="text-xs text-[#5b6b65]">
            Expenses subtract from profit.
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">
              {editing ? "Save Changes" : "Add Expense"}
            </button>
            <button type="button" onClick={resetForm} className="btn-ghost">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="card p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-xl">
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
          <label className="label">Category</label>
          <select className="input" value={fCategory} onChange={(e) => setFCategory(e.target.value)}>
            <option value="">All</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <div className="text-sm text-[#5b6b65]">
            Total: <span className="num text-red-600">{fmtMoney(total)}</span>
          </div>
        </div>
      </div>

      <div className="card p-4 sm:p-6">
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[#5b6b65] border-b border-[#e3e8e6]">
                <th className="py-2 pr-3 font-medium">Date</th>
                <th className="py-2 pr-3 font-medium">Category</th>
                <th className="py-2 pr-3 font-medium">Description</th>
                <th className="py-2 pr-3 font-medium">Profile</th>
                <th className="py-2 pr-3 font-medium text-right">Amount</th>
                <th className="py-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-[#5b6b65]">
                    No expenses yet.
                  </td>
                </tr>
              )}
              {filtered.map((x) => (
                <tr key={x.id} className="border-b border-[#e3e8e6] last:border-0">
                  <td className="py-2 pr-3">{fmtDate(x.date)}</td>
                  <td className="py-2 pr-3">{x.category}</td>
                  <td className="py-2 pr-3">{x.description}</td>
                  <td className="py-2 pr-3">{x.profile?.name}</td>
                  <td className="py-2 pr-3 text-right num text-red-600">
                    {fmtMoney(x.amount)}
                  </td>
                  <td className="py-2 text-right whitespace-nowrap">
                    <button onClick={() => startEdit(x)} className="text-brand-700 hover:underline mr-3">
                      Edit
                    </button>
                    <button onClick={() => remove(x.id)} className="text-red-600 hover:underline">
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
