"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StatCard } from "@/components/StatCard";
import MonthlyChart from "@/components/MonthlyChart";
import ExpenseDonut from "@/components/ExpenseDonut";
import { StatusBadge } from "@/components/StatusBadge";
import { fmtMoney, fmtDate } from "@/lib/format";

interface Summary {
  totalEarnings: number;
  totalExpenses: number;
  totalProfit: number;
  availableBalance: number;
  activeOrdersValue: number;
  cancelledCount: number;
  activeOrdersCount: number;
}

interface RecentOrder {
  id: number;
  date: string;
  clientName: string;
  orderId: string;
  orderValue: number;
  status: string;
  isDemo: boolean;
  profileName: string;
}

interface ProfileRow {
  id: number;
  name: string;
  earnings: number;
  profit: number;
  totalOrders: number;
}

interface ClientLTV {
  clientName: string;
  totalOrders: number;
  netEarnings: number;
  isRepeat: boolean;
}

interface CategorySlice {
  category: string;
  amount: number;
  count: number;
  pct: number;
}

export default function DashboardPage() {
  const [data, setData] = useState<{
    summary: Summary;
    monthly: { month: string; income: number; expenses: number }[];
    byProfile: ProfileRow[];
    clients: ClientLTV[];
    expenseCategories: CategorySlice[];
    recentOrders: RecentOrder[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/summary")
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => setError("Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-[#5b6b65]">Loading dashboard...</div>;
  if (error || !data) return <div className="text-red-600">{error || "No data"}</div>;

  const s = data.summary;

  return (
    <div className="space-y-6">
      {/* Top stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Total Earnings" value={s.totalEarnings} accent="green" />
        <StatCard label="Total Expenses" value={s.totalExpenses} accent="red" />
        <StatCard label="Total Profit" value={s.totalProfit} accent={s.totalProfit >= 0 ? "green" : "red"} />
        <StatCard
          label="Available Balance"
          value={s.availableBalance}
          accent="neutral"
          hint="Completed + Cleared − withdrawals"
        />
        <StatCard
          label="Active Orders Value"
          value={s.activeOrdersValue}
          accent="blue"
          hint={`${s.activeOrdersCount} active order(s) · separate`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2">
          <MonthlyChart data={data.monthly} />
        </div>

        {/* Top profiles by earnings */}
        <div className="card p-4 sm:p-6">
          <h2 className="font-semibold text-brand-900 mb-3">Top Profiles by Earnings</h2>
          {data.byProfile.length === 0 ? (
            <div className="text-[#5b6b65] text-sm">No profiles yet.</div>
          ) : (
            <ul className="space-y-2">
              {data.byProfile.slice(0, 7).map((p, i) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between text-sm border-b border-[#e3e8e6] last:border-0 pb-2 last:pb-0"
                >
                  <span className="flex items-center gap-2">
                    <span className="text-brand-600 font-bold w-4">{i + 1}</span>
                    <span className="text-brand-950">{p.name}</span>
                  </span>
                  <span className="num text-brand-600">{fmtMoney(p.earnings)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Expense category breakdown + Top clients */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ExpenseDonut data={data.expenseCategories ?? []} />
        </div>

        {/* Top clients by lifetime value */}
        <div className="card p-4 sm:p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-brand-900">Top Clients</h2>
            <Link href="/clients" className="text-sm text-brand-700 hover:underline">
              View all →
            </Link>
          </div>
          {(data.clients ?? []).length === 0 ? (
            <div className="text-[#5b6b65] text-sm">No clients yet.</div>
          ) : (
            <ul className="space-y-2">
              {(data.clients ?? []).slice(0, 6).map((c, i) => (
                <li
                  key={c.clientName}
                  className="flex items-center justify-between text-sm border-b border-[#e3e8e6] last:border-0 pb-2 last:pb-0"
                >
                  <span className="flex items-center gap-2">
                    <span className="text-brand-600 font-bold w-4">{i + 1}</span>
                    <span className="text-brand-950">{c.clientName}</span>
                    {c.isRepeat && (
                      <span className="badge bg-brand-50 text-brand-700 border border-brand-200">
                        Repeat
                      </span>
                    )}
                  </span>
                  <span className="text-right">
                    <span className="num text-brand-600 block">{fmtMoney(c.netEarnings)}</span>
                    <span className="text-xs text-[#5b6b65]">{c.totalOrders} order(s)</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent orders */}
      <div className="card p-4 sm:p-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-brand-900">Recent Orders</h2>
          <Link href="/orders" className="text-sm text-brand-700 hover:underline">
            View all →
          </Link>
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
                <th className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recentOrders.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-[#5b6b65]">
                    No orders yet.
                  </td>
                </tr>
              )}
              {data.recentOrders.map((o) => (
                <tr key={o.id} className="border-b border-[#e3e8e6] last:border-0">
                  <td className="py-2 pr-3">{fmtDate(o.date)}</td>
                  <td className="py-2 pr-3">
                    {o.clientName}
                    {o.isDemo && (
                      <span className="ml-1 badge bg-gray-100 text-gray-600 border border-gray-200">
                        Demo
                      </span>
                    )}
                  </td>
                  <td className="py-2 pr-3">{o.profileName}</td>
                  <td className="py-2 pr-3 font-mono text-xs">{o.orderId}</td>
                  <td className="py-2 pr-3 text-right num">{fmtMoney(o.orderValue)}</td>
                  <td className="py-2">
                    <StatusBadge status={o.status} />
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
