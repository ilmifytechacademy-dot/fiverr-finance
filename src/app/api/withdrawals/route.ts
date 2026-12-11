export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

function parseDate(v: unknown): Date | null {
  if (typeof v !== "string") return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: Record<string, unknown> = {};
  if (from || to) {
    where.date = {};
    if (from) (where.date as Record<string, unknown>).gte = new Date(from);
    if (to) (where.date as Record<string, unknown>).lte = new Date(to + "T23:59:59");
  }

  const withdrawals = await prisma.withdrawal.findMany({
    where,
    orderBy: [{ date: "desc" }, { id: "desc" }],
  });
  return NextResponse.json({ withdrawals });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));

  const date = parseDate(body.date);
  const amount = Number(body.amount);

  if (!date) return NextResponse.json({ error: "Valid date required" }, { status: 400 });
  if (!body.method || !String(body.method).trim())
    return NextResponse.json({ error: "Method required" }, { status: 400 });
  if (!Number.isFinite(amount) || amount <= 0)
    return NextResponse.json({ error: "Amount must be > 0" }, { status: 400 });

  const withdrawal = await prisma.withdrawal.create({
    data: {
      date,
      amount: round2(amount),
      method: String(body.method).trim(),
    },
  });
  return NextResponse.json({ withdrawal }, { status: 201 });
}
