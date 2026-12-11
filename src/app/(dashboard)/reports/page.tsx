"use client";

import { useCallback, useEffect, useState } from "react";
import { fmtMoney } from "@/lib/format";

interface MonthlyRow {
  month: string;
  income: number;
  expenses: number;
  profit: number;
}

interface ProfileMonthRow {
  profile: string;
  month: string;
  earnings: number;
  expenses: number;
  profit: number;
}

export default function ReportsPage() {
  const [monthly, setMonthly] = useState<MonthlyRow[]>([]);
  const [byProfileMonth, setByProfileMonth] = useState<ProfileMonthRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [o, e, p] = await Promise.all([
      fetch("/api/orders").then((r) => r.json()),
      fetch("/api/expenses").then((r) => r.json()),
      fetch("/api/profiles").then((r) => r.json()),
    ]);
    const orders = o.orders ?? [];
    const expenses = e.expenses ?? [];
    const profiles = p.profiles ?? [];

    // profit by month (overall)
    const map = new Map<string, MonthlyRow>();
    for (const ord of orders) {
      if (ord.status !== "COMPLETED" && ord.status !== "CLEARED") continue;
      const d = new Date(ord.date);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const r = map.get(k) ?? { month: k, income: 0, expenses: 0, profit: 0 };
      r.income = Math.round((r.income + ord.orderValue * 0.8) * 100) / 100;
      map.set(k, r);
    }
    for (const x of expenses) {
      const d = new Date(x.date);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const r = map.get(k) ?? { month: k, income: 0, expenses: 0, profit: 0 };
      r.expenses = Math.round((r.expenses + x.amount) * 100) / 100;
      map.set(k, r);
    }
    const monthly = Array.from(map.values())
      .map((r) => ({ ...r, profit: Math.round((r.income - r.expenses) * 100) / 100 }))
      .sort((a, b) => a.month.localeCompare(b.month));
    setMonthly(monthly);

    // monthly summary by profile
    const nameById = new Map<number, string>(profiles.map((p: { id: number; name: string }) => [p.id, p.name]));
    const pm = new Map<string, ProfileMonthRow>();
    for (const ord of orders) {
      if (ord.status !== "COMPLETED" && ord.status !== "CLEARED") continue;
      const d = new Date(ord.date);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const key = `${ord.profileId}|${k}`;
      const r = pm.get(key) ?? {
        profile: nameById.get(ord.profileId) ?? "—",
        month: k,
        earnings: 0,
        expenses: 0,
        profit: 0,
      };
      r.earnings = Math.round((r.earnings + ord.orderValue * 0.8) * 100) / 100;
      pm.set(key, r);
    }
    for (const x of expenses) {
      const d = new Date(x.date);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const key = `${x.profileId}|${k}`;
      const r = pm.get(key) ?? {
        profile: nameById.get(x.profileId) ?? "—",
        month: k,
        earnings: 0,
        expenses: 0,
        profit: 0,
      };
      r.expenses = Math.round((r.expenses + x.amount) * 100) / 100;
      pm.set(key, r);
    }
    const byProfileMonth = Array.from(pm.values())
      .map((r) => ({ ...r, profit: Math.round((r.earnings - r.expenses) * 100) / 100 }))
      .sort((a, b) => a.month.localeCompare(b.month) || a.profile.localeCompare(b.profile));
    setByProfileMonth(byProfileMonth);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function exportCsv(type: string) {
    window.location.href = `/api/reports?type=${type}`;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-brand-900">Reports</h1>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => exportCsv("monthly")} className="btn-ghost text-sm">
            Export Monthly (CSV)
          </button>
          <button onClick={() => exportCsv("profiles")} className="btn-ghost text-sm">
            Export Profiles (CSV)
          </button>
          <button onClick={() => exportCsv("orders")} className="btn-ghost text-sm">
            Export Orders (CSV)
          </button>
          <button onClick={() => window.print()} className="btn-primary text-sm">
            Print / Save as PDF
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-[#5b6b65]">Loading reports...</div>
      ) : (
        <>
          <div className="card p-4 sm:p-6">
            <h2 className="font-semibold text-brand-900 mb-3">Total Profit by Month</h2>
            {monthly.length === 0 ? (
              <div className="text-[#5b6b65]">No data yet.</div>
            ) : (
              <div className="table-wrap">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[#5b6b65] border-b border-[#e3e8e6]">
                      <th className="py-2 pr-3 font-medium">Month</th>
                      <th className="py-2 pr-3 font-medium text-right">Income (Net)</th>
                      <th className="py-2 pr-3 font-medium text-right">Expenses</th>
                      <th className="py-2 font-medium text-right">Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthly.map((r) => (
                      <tr key={r.month} className="border-b border-[#e3e8e6] last:border-0">
                        <td className="py-2 pr-3 font-medium">{r.month}</td>
                        <td className="py-2 pr-3 text-right num text-brand-600">{fmtMoney(r.income)}</td>
                        <td className="py-2 pr-3 text-right num text-red-600">{fmtMoney(r.expenses)}</td>
                        <td className={`py-2 text-right num ${r.profit >= 0 ? "text-brand-600" : "text-red-600"}`}>
                          {fmtMoney(r.profit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card p-4 sm:p-6">
            <h2 className="font-semibold text-brand-900 mb-3">Monthly Summary by Profile</h2>
            {byProfileMonth.length === 0 ? (
              <div className="text-[#5b6b65]">No data yet.</div>
            ) : (
              <div className="table-wrap">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[#5b6b65] border-b border-[#e3e8e6]">
                      <th className="py-2 pr-3 font-medium">Month</th>
                      <th className="py-2 pr-3 font-medium">Profile</th>
                      <th className="py-2 pr-3 font-medium text-right">Earnings (Net)</th>
                      <th className="py-2 pr-3 font-medium text-right">Expenses</th>
                      <th className="py-2 font-medium text-right">Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {byProfileMonth.map((r, i) => (
                      <tr key={i} className="border-b border-[#e3e8e6] last:border-0">
                        <td className="py-2 pr-3">{r.month}</td>
                        <td className="py-2 pr-3">{r.profile}</td>
                        <td className="py-2 pr-3 text-right num text-brand-600">{fmtMoney(r.earnings)}</td>
                        <td className="py-2 pr-3 text-right num text-red-600">{fmtMoney(r.expenses)}</td>
                        <td className={`py-2 text-right num ${r.profit >= 0 ? "text-brand-600" : "text-red-600"}`}>
                          {fmtMoney(r.profit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
