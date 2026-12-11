"use client";

import { STATUS_LABEL, STATUS_STYLE } from "@/lib/format";

export function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLE[status] ?? "bg-gray-100 text-gray-700";
  return (
    <span className={`badge ${style}`}>{STATUS_LABEL[status] ?? status}</span>
  );
}
