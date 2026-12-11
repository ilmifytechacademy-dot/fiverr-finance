"use client";

import { useCallback, useEffect, useState } from "react";
import { fmtMoney } from "@/lib/format";

interface ProfileRow {
  id: number;
  name: string;
  totalOrders: number;
  earnings: number;
  expenses: number;
  profit: number;
  margin: number;
}

export default function ProfilesPage() {
  const [rows, setRows] = useState<ProfileRow[]>([]);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch("/api/summary").then((r) => r.json());
    setRows(r.byProfile ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addProfile(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMsg("");
    const res = await fetch("/api/profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName }),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Failed to add profile");
      return;
    }
    setMsg("Profile added");
    setNewName("");
    load();
  }

  async function saveEdit(id: number) {
    setError("");
    const res = await fetch(`/api/profiles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName }),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Failed to update profile");
      return;
    }
    setEditingId(null);
    setMsg("Profile updated");
    load();
  }

  async function remove(id: number, name: string) {
    if (!confirm(`Delete profile "${name}"? Its orders and expenses will also be removed.`))
      return;
    const res = await fetch(`/api/profiles/${id}`, { method: "DELETE" });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Failed to delete profile");
      return;
    }
    setMsg("Profile deleted");
    load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-brand-900">Profiles</h1>

      {msg && <div className="card p-3 text-sm text-brand-700">{msg}</div>}

      {/* Add profile */}
      <form onSubmit={addProfile} className="card p-4 flex flex-wrap gap-3 items-end max-w-2xl">
        <div className="flex-1 min-w-[200px]">
          <label className="label">Add new profile</label>
          <input
            className="input"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Profile name"
            required
          />
        </div>
        <button type="submit" className="btn-primary">
          Add Profile
        </button>
      </form>

      {error && <div className="text-sm text-red-600">{error}</div>}

      {loading ? (
        <div className="text-[#5b6b65]">Loading profiles...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.length === 0 && (
            <div className="card p-6 text-[#5b6b65] col-span-full text-center">
              No profiles yet. Add your first profile above.
            </div>
          )}
          {rows.map((p) => (
            <div key={p.id} className="card p-4 sm:p-5">
              {editingId === p.id ? (
                <div className="space-y-2">
                  <input
                    className="input"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <button onClick={() => saveEdit(p.id)} className="btn-primary text-sm">
                      Save
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="btn-ghost text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold text-brand-900">{p.name}</h3>
                    <div className="flex gap-2 text-sm">
                      <button
                        onClick={() => {
                          setEditingId(p.id);
                          setEditName(p.name);
                        }}
                        className="text-brand-700 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => remove(p.id, p.name)}
                        className="text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#5b6b65]">Total Orders</span>
                      <span className="num">{p.totalOrders}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5b6b65]">Total Earnings</span>
                      <span className="num text-brand-600">{fmtMoney(p.earnings)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5b6b65]">Expenses</span>
                      <span className="num text-red-600">{fmtMoney(p.expenses)}</span>
                    </div>
                    <div className="flex justify-between border-t border-[#e3e8e6] pt-1">
                      <span className="text-[#5b6b65] font-medium">Profit</span>
                      <span
                        className={`num ${p.profit >= 0 ? "text-brand-600" : "text-red-600"}`}
                      >
                        {fmtMoney(p.profit)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5b6b65]">Margin</span>
                      <span
                        className={`num ${
                          p.margin >= 0 ? "text-brand-600" : "text-red-600"
                        }`}
                      >
                        {p.margin.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
