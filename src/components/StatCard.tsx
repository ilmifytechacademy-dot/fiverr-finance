"use client";

import { fmtMoney } from "@/lib/format";

export function StatCard({
  label,
  value,
  accent,
  hint,
}: {
  label: string;
  value: number;
  accent?: "green" | "red" | "blue" | "neutral";
  hint?: string;
}) {
  const color =
    accent === "green"
      ? "text-brand-600"
      : accent === "red"
      ? "text-red-600"
      : accent === "blue"
      ? "text-blue-600"
      : "text-brand-950";

  return (
    <div className="card p-4 sm:p-5">
      <div className="text-sm text-[#5b6b65] font-medium">{label}</div>
      <div className={`num text-2xl sm:text-3xl mt-1 ${color}`}>{fmtMoney(value)}</div>
      {hint && <div className="text-xs text-[#5b6b65] mt-1">{hint}</div>}
    </div>
  );
}
