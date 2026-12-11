"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";

export interface MonthlyPoint {
  month: string;
  income: number;
  expenses: number;
}

export default function MonthlyChart({ data }: { data: MonthlyPoint[] }) {
  if (!data.length) {
    return (
      <div className="card p-6 text-center text-[#5b6b65]">
        No income or expenses recorded yet. Data will appear here once you add
        orders and expenses.
      </div>
    );
  }

  const ticks = data.map((d) => d.month.slice(5) + "/" + d.month.slice(2, 4));

  return (
    <div className="card p-4 sm:p-6">
      <h2 className="font-semibold text-brand-900 mb-4">
        Monthly Income vs Expenses
      </h2>
      <div className="h-64 sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 4, right: 8, left: 0, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e3e8e6" />
            <XAxis
              dataKey="month"
              tickFormatter={(m: string) => m.slice(5) + "/" + m.slice(2, 4)}
              tick={{ fontSize: 12, fill: "#5b6b65" }}
            />
            <YAxis
              tick={{ fontSize: 12, fill: "#5b6b65" }}
              tickFormatter={(v: number) => "$" + v}
              width={60}
            />
            <Tooltip
              formatter={(value: number | string) => "$" + Number(value).toFixed(2)}
            />
            <Legend />
            <Bar dataKey="income" name="Income (net)" fill="#047857" radius={[4, 4, 0, 0]} />
            <Bar dataKey="expenses" name="Expenses" fill="#dc2626" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
