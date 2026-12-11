"use client";

import { useEffect, useMemo, useState } from "react";
import { fmtMoney, fmtDate } from "@/lib/format";

interface ClientRow {
  clientName: string;
  totalOrders: number;
  totalValue: number;
  netEarnings: number;
  lastOrderDate: string | null;
  isRepeat: boolean;
}

export default function ClientsPage() {
  const [rows, setRows] = useState<ClientRow[]>([]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"value" | "orders" | "recent">("value");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/summary")
      .then((r) => r.json())
      .then((d) => setRows(d.clients ?? []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let list = rows;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((c) => c.clientName.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => {
      if (sort === "orders") return b.totalOrders - a.totalOrders;
      if (sort === "recent")
        return (
          new Date(b.lastOrderDate ?? 0).getTime() -
          new Date(a.lastOrderDate ?? 0).getTime()
        );
      return b.netEarnings - a.netEarnings;
    });
  }, [rows, query, sort]);

  const repeatCount = rows.filter((r) => r.isRepeat).length;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-brand-900">Clients</h1>
      <p className="text-sm text-[#5b6b65]">
        Lifetime value per client — who to upsell, who&apos;s a one-hit wonder.
        Cancelled orders excluded.
      </p>

      <div className="flex flex-wrap gap-3 items-center">
        <input
          className="input max-w-xs"
          placeholder="Search clients..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="input max-w-[180px]"
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
        >
          <option value="value">Sort by lifetime value</option>
          <option value="orders">Sort by order count</option>
          <option value="recent">Sort by most recent</option>
        </select>
        <span className="text-sm text-[#5b6b65] ml-auto">
          {rows.length} client{rows.length === 1 ? "" : "s"} ·{" "}
          <span className="font-medium text-brand-700">
            {repeatCount} repeat
          </span>
        </span>
      </div>

      {loading ? (
        <div className="text-[#5b6b65]">Loading clients...</div>
      ) : (
        <div className="card p-4 sm:p-6 table-wrap">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[#5b6b65] border-b border-[#e3e8e6]">
                <th className="py-2 pr-3 font-medium">Client</th>
                <th className="py-2 pr-3 font-medium text-right">Orders</th>
                <th className="py-2 pr-3 font-medium text-right">Total Value</th>
                <th className="py-2 pr-3 font-medium text-right">Lifetime Value</th>
                <th className="py-2 pr-3 font-medium">Last Order</th>
                <th className="py-2 font-medium">Type</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#5b6b65]">
                    {rows.length === 0
                      ? "No clients yet. Add orders and they'll appear here."
                      : "No clients match your search."}
                  </td>
                </tr>
              )}
              {filtered.map((c) => (
                <tr key={c.clientName} className="border-b border-[#e3e8e6] last:border-0">
                  <td className="py-2 pr-3 font-medium text-brand-950">
                    {c.clientName}
                  </td>
                  <td className="py-2 pr-3 text-right num">{c.totalOrders}</td>
                  <td className="py-2 pr-3 text-right num">{fmtMoney(c.totalValue)}</td>
                  <td className="py-2 pr-3 text-right num text-brand-600">
                    {fmtMoney(c.netEarnings)}
                  </td>
                  <td className="py-2 pr-3">
                    {c.lastOrderDate ? fmtDate(c.lastOrderDate) : "—"}
                  </td>
                  <td className="py-2">
                    {c.isRepeat ? (
                      <span className="badge bg-brand-50 text-brand-700 border border-brand-200">
                        Repeat
                      </span>
                    ) : (
                      <span className="badge bg-gray-50 text-gray-600 border border-gray-200">
                        One-time
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
