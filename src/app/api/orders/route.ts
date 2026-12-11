export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

const VALID_STATUSES = ["ACTIVE", "COMPLETED", "CLEARED", "CANCELLED"];

function parseDate(v: unknown): Date | null {
  if (typeof v !== "string") return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const profileId = searchParams.get("profileId");
  const status = searchParams.get("status");
  const client = searchParams.get("client");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: Record<string, unknown> = {};
  if (profileId) where.profileId = Number(profileId);
  if (status) where.status = status;
  if (client) where.clientName = { contains: client };
  if (from || to) {
    where.date = {};
    if (from) (where.date as Record<string, unknown>).gte = new Date(from);
    if (to) (where.date as Record<string, unknown>).lte = new Date(to + "T23:59:59");
  }

  const orders = await prisma.order.findMany({
    where,
    include: { profile: true },
    orderBy: [{ date: "desc" }, { id: "desc" }],
  });

  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));

  const date = parseDate(body.date);
  const orderValue = Number(body.orderValue);

  if (!date) return NextResponse.json({ error: "Valid date required" }, { status: 400 });
  if (!body.clientName || !String(body.clientName).trim())
    return NextResponse.json({ error: "Client name required" }, { status: 400 });
  if (!body.profileId)
    return NextResponse.json({ error: "Profile required" }, { status: 400 });
  if (!body.orderId || !String(body.orderId).trim())
    return NextResponse.json({ error: "Order ID required" }, { status: 400 });
  if (!Number.isFinite(orderValue) || orderValue <= 0)
    return NextResponse.json({ error: "Order value must be > 0" }, { status: 400 });
  if (!VALID_STATUSES.includes(body.status))
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });

  try {
    const order = await prisma.order.create({
      data: {
        date,
        clientName: String(body.clientName).trim(),
        profileId: Number(body.profileId),
        orderId: String(body.orderId).trim(),
        orderValue: round2(orderValue),
        status: body.status,
      },
      include: { profile: true },
    });
    return NextResponse.json({ order }, { status: 201 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to create order";
    if (msg.includes("Unique")) {
      return NextResponse.json({ error: "Order ID already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
