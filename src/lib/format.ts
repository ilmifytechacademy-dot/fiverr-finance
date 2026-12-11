"use client";

export function fmtMoney(n: number, opts?: { sign?: boolean }): string {
  const abs = Math.abs(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (opts?.sign) {
    return (n < 0 ? "-$" : "+$") + abs;
  }
  return (n < 0 ? "-$" : "$") + abs;
}

export function fmtDate(d: string | Date): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export const STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Active",
  COMPLETED: "Completed",
  CLEARED: "Cleared",
  CANCELLED: "Cancelled",
};

export const STATUS_STYLE: Record<string, string> = {
  ACTIVE: "bg-blue-50 text-blue-700 border border-blue-200",
  COMPLETED: "bg-amber-50 text-amber-700 border border-amber-200",
  CLEARED: "bg-brand-50 text-brand-700 border border-brand-200",
  CANCELLED: "bg-red-50 text-red-700 border border-red-200",
};

export const EXPENSE_CATEGORIES = [
  "Device Cost",
  "Salary",
  "Software",
  "Ads",
  "Other",
];

export const ORDER_STATUSES = ["ACTIVE", "COMPLETED", "CLEARED", "CANCELLED"];
