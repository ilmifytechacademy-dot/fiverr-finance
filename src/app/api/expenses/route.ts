export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { EXPENSE_CATEGORIES } from "@/lib/categories";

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
  const profileId = searchParams.get("profileId");
  const category = searchParams.get("category");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: Record<string, unknown> = {};
  if (profileId) where.profileId = Number(profileId);
  if (category) where.category = category;
  if (from || to) {
    where.date = {};
    if (from) (where.date as Record<string, unknown>).gte = new Date(from);
    if (to) (where.date as Record<string, unknown>).lte = new Date(to + "T23:59:59");
  }

  const expenses = await prisma.expense.findMany({
    where,
    include: { profile: true },
    orderBy: [{ date: "desc" }, { id: "desc" }],
  });
  return NextResponse.json({ expenses });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));

  const date = parseDate(body.date);
  const amount = Number(body.amount);

  if (!date) return NextResponse.json({ error: "Valid date required" }, { status: 400 });
  if (!EXPENSE_CATEGORIES.includes(body.category))
    return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  if (!body.profileId)
    return NextResponse.json({ error: "Profile required" }, { status: 400 });
  if (!Number.isFinite(amount) || amount <= 0)
    return NextResponse.json({ error: "Amount must be > 0" }, { status: 400 });

  const expense = await prisma.expense.create({
    data: {
      date,
      category: body.category,
      description: String(body.description ?? "").trim(),
      amount: round2(amount),
      profileId: Number(body.profileId),
    },
    include: { profile: true },
  });
  return NextResponse.json({ expense }, { status: 201 });
}
