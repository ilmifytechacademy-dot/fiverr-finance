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

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const body = await req.json().catch(() => ({}));

  const data: Record<string, unknown> = {};
  if (body.date !== undefined) {
    const d = parseDate(body.date);
    if (!d) return NextResponse.json({ error: "Invalid date" }, { status: 400 });
    data.date = d;
  }
  if (body.category !== undefined) {
    if (!EXPENSE_CATEGORIES.includes(body.category))
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    data.category = body.category;
  }
  if (body.description !== undefined) data.description = String(body.description).trim();
  if (body.amount !== undefined) {
    const v = Number(body.amount);
    if (!Number.isFinite(v) || v <= 0)
      return NextResponse.json({ error: "Amount must be > 0" }, { status: 400 });
    data.amount = round2(v);
  }
  if (body.profileId !== undefined) data.profileId = Number(body.profileId);

  try {
    const expense = await prisma.expense.update({
      where: { id },
      data,
      include: { profile: true },
    });
    return NextResponse.json({ expense });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to update expense";
    if (msg.includes("Record to update not found"))
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  if (!Number.isFinite(id))
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  try {
    await prisma.expense.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to delete expense";
    if (msg.includes("Record to delete does not exist"))
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
