/**
 * Fiverr Finance — core money logic.
 *
 * BALANCE RULES (must be followed exactly):
 *  - Fiverr fee = 20% of Order Value. Net Earnings = Order Value - 20% fee.
 *  - Cancelled orders are excluded from ALL money totals, but are listed and counted.
 *  - Available Balance = (Completed + Cleared net earnings) - withdrawals.
 *  - Active orders are SEPARATE. Never add Active into Available.
 *  - Total balance = Available only (no separate Clearing box).
 */

export const FIVERR_FEE_RATE = 0.2;

export type OrderStatus = "ACTIVE" | "COMPLETED" | "CLEARED" | "CANCELLED";

export interface OrderLike {
  orderValue: number;
  status: string;
  profileId: number;
  date: Date | string;
  clientName?: string;
}

export interface ExpenseLike {
  amount: number;
  profileId: number;
  date: Date | string;
  category: string;
}

export interface WithdrawalLike {
  amount: number;
  date: Date | string;
}

/** Net earnings for a single order value (Order Value - 20% fee). */
export function netEarningsOf(orderValue: number): number {
  return round2(orderValue * (1 - FIVERR_FEE_RATE));
}

/** Fiverr fee (20%) for a single order value. */
export function feeOf(orderValue: number): number {
  return round2(orderValue * FIVERR_FEE_RATE);
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function isCancelled(o: OrderLike): boolean {
  return o.status === "CANCELLED";
}

/**
 * Compute the full money summary.
 * Cancelled orders are excluded from every money figure.
 */
export function computeSummary(
  orders: OrderLike[],
  expenses: ExpenseLike[],
  withdrawals: WithdrawalLike[]
) {
  // Only non-cancelled orders carry money.
  const live = orders.filter((o) => !isCancelled(o));

  // Realized earnings = Completed + Cleared (these are the "cleared/clearing" bucket).
  const completedCleared = live.filter(
    (o) => o.status === "COMPLETED" || o.status === "CLEARED"
  );
  const realizedNet = sum(
    completedCleared.map((o) => netEarningsOf(o.orderValue))
  );

  // Active is a separate bucket — never added to realized/available.
  const activeOrders = live.filter((o) => o.status === "ACTIVE");
  const activeNet = sum(activeOrders.map((o) => netEarningsOf(o.orderValue)));

  const totalExpenses = sum(expenses.map((e) => e.amount));
  const totalWithdrawn = sum(withdrawals.map((w) => w.amount));

  // Available Balance = (Completed + Cleared net) - withdrawals. ONE box.
  const availableBalance = realizedNet - totalWithdrawn;

  const totalEarnings = realizedNet;
  const totalProfit = realizedNet - totalExpenses;

  return {
    totalEarnings: round2(totalEarnings),
    totalExpenses: round2(totalExpenses),
    totalProfit: round2(totalProfit),
    availableBalance: round2(availableBalance),
    activeOrdersValue: round2(activeNet),
    activeOrdersCount: activeOrders.length,
    completedClearedCount: completedCleared.length,
    cancelledCount: orders.length - live.length,
    totalWithdrawn: round2(totalWithdrawn),
  };
}

export type Summary = ReturnType<typeof computeSummary>;

/** Aggregate net earnings by profile (non-cancelled only). */
export function earningsByProfile(orders: OrderLike[]) {
  const map = new Map<number, number>();
  for (const o of orders) {
    if (isCancelled(o)) continue;
    const net = netEarningsOf(o.orderValue);
    map.set(o.profileId, round2((map.get(o.profileId) ?? 0) + net));
  }
  return map;
}

/** Aggregate expenses by profile. */
export function expensesByProfile(expenses: ExpenseLike[]) {
  const map = new Map<number, number>();
  for (const e of expenses) {
    map.set(e.profileId, round2((map.get(e.profileId) ?? 0) + e.amount));
  }
  return map;
}

/** Month key "YYYY-MM" for a date. */
export function monthKey(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Monthly income (net of Completed+Cleared) vs expenses.
 * Cancelled excluded. Active excluded from income (separate bucket).
 */
export function monthlyIncomeVsExpense(
  orders: OrderLike[],
  expenses: ExpenseLike[]
): { month: string; income: number; expenses: number; profit: number }[] {
  const live = orders.filter((o) => !isCancelled(o));
  const completedCleared = live.filter(
    (o) => o.status === "COMPLETED" || o.status === "CLEARED"
  );

  const income = new Map<string, number>();
  for (const o of completedCleared) {
    const k = monthKey(o.date);
    income.set(k, round2((income.get(k) ?? 0) + netEarningsOf(o.orderValue)));
  }

  const exp = new Map<string, number>();
  for (const e of expenses) {
    const k = monthKey(e.date);
    exp.set(k, round2((exp.get(k) ?? 0) + e.amount));
  }

  const months = new Set<string>([...income.keys(), ...exp.keys()]);
  return Array.from(months)
    .sort()
    .map((m) => {
      const i = income.get(m) ?? 0;
      const e = exp.get(m) ?? 0;
      return { month: m, income: i, expenses: e, profit: round2(i - e) };
    });
}

function sum(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0);
}

export interface ClientLTV {
  clientName: string;
  totalOrders: number;
  totalValue: number; // gross order value (non-cancelled)
  netEarnings: number; // lifetime value (net, realized + active)
  lastOrderDate: Date | string | null;
  isRepeat: boolean; // 2+ orders
}

/**
 * Client lifetime value — aggregate every non-cancelled order by client name.
 * "Ahmed has given me 9 orders, $2,300 total" → who to upsell, who's one-hit.
 * Repeat = 2 or more orders.
 */
export function clientLifetimeValue(orders: OrderLike[]): ClientLTV[] {
  const map = new Map<string, ClientLTV>();
  for (const o of orders) {
    if (isCancelled(o)) continue;
    const name = (o.clientName ?? "Unknown").trim() || "Unknown";
    const cur = map.get(name) ?? {
      clientName: name,
      totalOrders: 0,
      totalValue: 0,
      netEarnings: 0,
      lastOrderDate: null,
      isRepeat: false,
    };
    cur.totalOrders += 1;
    cur.totalValue = round2(cur.totalValue + o.orderValue);
    cur.netEarnings = round2(cur.netEarnings + netEarningsOf(o.orderValue));
    const t = new Date(o.date).getTime();
    if (!cur.lastOrderDate || t > new Date(cur.lastOrderDate).getTime()) {
      cur.lastOrderDate = o.date;
    }
    map.set(name, cur);
  }
  return Array.from(map.values())
    .map((c) => ({ ...c, isRepeat: c.totalOrders >= 2 }))
    .sort((a, b) => b.netEarnings - a.netEarnings);
}

export interface ExpenseCategoryTotal {
  category: string;
  amount: number;
  count: number;
  pct: number; // % of total expenses
}

/**
 * Expense breakdown by category (Device Cost / Salary / Software / Ads / Other).
 * Shows where the money leaks — usually Ads or Software.
 */
export function expensesByCategory(expenses: ExpenseLike[]): ExpenseCategoryTotal[] {
  const map = new Map<string, { amount: number; count: number }>();
  for (const e of expenses) {
    const cat = e.category || "Other";
    const cur = map.get(cat) ?? { amount: 0, count: 0 };
    cur.amount = round2(cur.amount + e.amount);
    cur.count += 1;
    map.set(cat, cur);
  }
  const total = sum(Array.from(map.values()).map((v) => v.amount));
  return Array.from(map.entries())
    .map(([category, v]) => ({
      category,
      amount: v.amount,
      count: v.count,
      pct: total > 0 ? round2((v.amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

/** Margin % for a profile: profit / earnings (0 when earnings is 0). */
export function marginPct(profit: number, earnings: number): number {
  if (earnings <= 0) return 0;
  return round2((profit / earnings) * 100);
}
