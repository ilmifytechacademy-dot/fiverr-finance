export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { netEarningsOf, round2, monthKey } from "@/lib/finance";

function esc(v: string | number): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") ?? "orders"; // orders | monthly | profiles

  if (type === "monthly") {
    const [orders, expenses] = await Promise.all([
      prisma.order.findMany(),
      prisma.expense.findMany(),
    ]);
    const rows = new Map<string, { income: number; expenses: number }>();
    for (const o of orders) {
      if (o.status === "CANCELLED") continue;
      if (o.status !== "COMPLETED" && o.status !== "CLEARED") continue;
      const k = monthKey(o.date);
      const r = rows.get(k) ?? { income: 0, expenses: 0 };
      r.income = round2(r.income + netEarningsOf(o.orderValue));
      rows.set(k, r);
    }
    for (const e of expenses) {
      const k = monthKey(e.date);
      const r = rows.get(k) ?? { income: 0, expenses: 0 };
      r.expenses = round2(r.expenses + e.amount);
      rows.set(k, r);
    }
    let csv = "Month,Income (Net),Expenses,Profit\n";
    for (const k of Array.from(rows.keys()).sort()) {
      const r = rows.get(k)!;
      csv += `${k},${r.income},${r.expenses},${round2(r.income - r.expenses)}\n`;
    }
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="monthly-summary.csv"',
      },
    });
  }

  if (type === "profiles") {
    const [profiles, orders, expenses] = await Promise.all([
      prisma.profile.findMany({ orderBy: { id: "asc" } }),
      prisma.order.findMany(),
      prisma.expense.findMany(),
    ]);
    let csv = "Profile,Total Orders,Total Earnings (Net),Expenses,Profit\n";
    for (const p of profiles) {
      const live = orders.filter((o) => o.profileId === p.id && o.status !== "CANCELLED");
      const cc = live.filter(
        (o) => o.status === "COMPLETED" || o.status === "CLEARED"
      );
      const earnings = round2(cc.reduce((s, o) => s + netEarningsOf(o.orderValue), 0));
      const exp = round2(
        expenses.filter((e) => e.profileId === p.id).reduce((s, e) => s + e.amount, 0)
      );
      csv += `${esc(p.name)},${live.length},${earnings},${exp},${round2(earnings - exp)}\n`;
    }
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="profiles-summary.csv"',
      },
    });
  }

  // default: orders
  const orders = await prisma.order.findMany({ include: { profile: true } });
  let csv = "Date,Client,Profile,Order ID,Order Value,Fiverr Fee (20%),Net Earnings,Status\n";
  const sorted = [...orders].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  for (const o of sorted) {
    const fee = o.status === "CANCELLED" ? 0 : round2(o.orderValue * 0.2);
    const net = o.status === "CANCELLED" ? 0 : netEarningsOf(o.orderValue);
    csv += `${new Date(o.date).toISOString().slice(0, 10)},${esc(o.clientName)},${esc(
      o.profile.name
    )},${esc(o.orderId)},${o.orderValue},${fee},${net},${o.status}\n`;
  }
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="orders.csv"',
    },
  });
}
