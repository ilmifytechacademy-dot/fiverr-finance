export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  computeSummary,
  monthlyIncomeVsExpense,
  netEarningsOf,
  round2,
  clientLifetimeValue,
  expensesByCategory,
  marginPct,
} from "@/lib/finance";

export async function GET() {
  const [orders, expenses, withdrawals, profiles] = await Promise.all([
    prisma.order.findMany({ include: { profile: true } }),
    prisma.expense.findMany(),
    prisma.withdrawal.findMany(),
    prisma.profile.findMany({ orderBy: { id: "asc" } }),
  ]);

  const summary = computeSummary(orders, expenses, withdrawals);
  const monthly = monthlyIncomeVsExpense(orders, expenses);

  // Top profiles by earnings (net, non-cancelled) + margin %.
  const byProfile = profiles
    .map((p) => {
      const pOrders = orders.filter((o) => o.profileId === p.id);
      const liveOrders = pOrders.filter((o) => o.status !== "CANCELLED");
      const completedCleared = liveOrders.filter(
        (o) => o.status === "COMPLETED" || o.status === "CLEARED"
      );
      const earnings = round2(
        completedCleared.reduce((s, o) => s + netEarningsOf(o.orderValue), 0)
      );
      const pExpenses = round2(
        expenses.filter((e) => e.profileId === p.id).reduce((s, e) => s + e.amount, 0)
      );
      const profit = round2(earnings - pExpenses);
      return {
        id: p.id,
        name: p.name,
        totalOrders: liveOrders.length,
        earnings,
        expenses: pExpenses,
        profit,
        margin: marginPct(profit, earnings),
      };
    })
    .sort((a, b) => b.earnings - a.earnings);

  // Client lifetime value + expense category breakdown.
  const clients = clientLifetimeValue(orders);
  const expenseCategories = expensesByCategory(expenses);

  // Recent orders (latest 8, any status).
  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 8)
    .map((o) => ({
      id: o.id,
      date: o.date,
      clientName: o.clientName,
      orderId: o.orderId,
      orderValue: o.orderValue,
      status: o.status,
      isDemo: o.isDemo,
      profileName: o.profile?.name ?? "—",
    }));

  return NextResponse.json({
    summary,
    monthly,
    byProfile,
    clients,
    expenseCategories,
    recentOrders,
  });
}
