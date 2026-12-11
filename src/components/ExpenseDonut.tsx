"use client";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";
import { fmtMoney } from "@/lib/format";

export interface CategorySlice {
  category: string;
  amount: number;
  count: number;
  pct: number;
}

// Fixed palette for the 5 categories (matches the green/white theme).
const COLORS: Record<string, string> = {
  "Device Cost": "#047857", // emerald-700
  Salary: "#2563eb", // blue-600
  Software: "#7c3aed", // violet-600
  Ads: "#ea580c", // orange-600
  Other: "#64748b", // slate-500
};

export default function ExpenseDonut({ data }: { data: CategorySlice[] }) {
  const total = data.reduce((s, d) => s + d.amount, 0);
  const chartData = data.map((d) => ({ name: d.category, value: d.amount }));

  if (!chartData.length || total <= 0) {
    return (
      <div className="card p-6 text-center text-[#5b6b65]">
        No expenses recorded yet. Breakdown appears once you add expenses.
      </div>
    );
  }

  return (
    <div className="card p-4 sm:p-6">
      <h2 className="font-semibold text-brand-900 mb-1">Expenses by Category</h2>
      <p className="text-xs text-[#5b6b65] mb-3">
        Where the money leaks — Ads and Software are the usual suspects.
      </p>
      <div className="h-56 sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="45%"
              outerRadius="75%"
              paddingAngle={2}
              stroke="#ffffff"
              strokeWidth={2}
            >
              {chartData.map((d) => (
                <Cell key={d.name} fill={COLORS[d.name] ?? "#64748b"} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number | string, name: string) => [
                fmtMoney(Number(value)),
                name,
              ]}
            />
            <Legend
              formatter={(value: string) => {
                const slice = data.find((d) => d.category === value);
                return (
                  <span className="text-xs text-[#5b6b65]">
                    {value} ({slice?.pct ?? 0}%)
                  </span>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      {/* Top category callout */}
      <div className="mt-3 text-sm border-t border-[#e3e8e6] pt-3">
        {data[0] && (
          <p className="text-brand-950">
            <span className="font-semibold">{data[0].category}</span> is your
            biggest expense at{" "}
            <span className="num text-brand-600">{fmtMoney(data[0].amount)}</span>{" "}
            ({data[0].pct}% of ${total.toFixed(2)}).
          </p>
        )}
      </div>
    </div>
  );
}
