export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

const VALID_STATUSES = ["ACTIVE", "COMPLETED", "CLEARED", "CANCELLED"];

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
  if (body.clientName !== undefined) data.clientName = String(body.clientName).trim();
  if (body.profileId !== undefined) data.profileId = Number(body.profileId);
  if (body.orderId !== undefined) data.orderId = String(body.orderId).trim();
  if (body.orderValue !== undefined) {
    const v = Number(body.orderValue);
    if (!Number.isFinite(v) || v <= 0)
      return NextResponse.json({ error: "Order value must be > 0" }, { status: 400 });
    data.orderValue = round2(v);
  }
  if (body.status !== undefined) {
    if (!VALID_STATUSES.includes(body.status))
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    data.status = body.status;
  }

  try {
    const order = await prisma.order.update({
      where: { id },
      data,
      include: { profile: true },
    });
    return NextResponse.json({ order });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to update order";
    if (msg.includes("Record to update not found")) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (msg.includes("Unique")) {
      return NextResponse.json({ error: "Order ID already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  try {
    await prisma.order.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to delete order";
    if (msg.includes("Record to delete does not exist")) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
