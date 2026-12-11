export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/**
 * POST  -> seed a small set of clearly-marked DEMO orders (idempotent-ish).
 * DELETE-> remove ALL demo-flagged data in one click.
 *
 * Demo data uses neutral placeholders (Demo Client 1/2/3), never fake real
 * client names. The owner can wipe it in one click.
 */
export async function POST() {
  // Ensure 7 profiles exist.
  const existing = await prisma.profile.findMany({ orderBy: { id: "asc" } });
  let profiles = existing;
  if (existing.length < 7) {
    const toCreate = 7 - existing.length;
    const names: string[] = [];
    for (let i = 0; i < toCreate; i++) {
      names.push(`Profile ${existing.length + i + 1}`);
    }
    for (const name of names) {
      try {
        await prisma.profile.create({ data: { name } });
      } catch {
        // ignore unique conflicts
      }
    }
    profiles = await prisma.profile.findMany({ orderBy: { id: "asc" } });
  }

  // Seed 3 demo orders (marked isDemo). Use unique Order IDs.
  const demoOrders = [
    {
      date: new Date(),
      clientName: "Demo Client 1",
      profileId: profiles[0].id,
      orderId: "DEMO-1",
      orderValue: 100,
      status: "COMPLETED",
    },
    {
      date: new Date(),
      clientName: "Demo Client 2",
      profileId: profiles[1 % profiles.length].id,
      orderId: "DEMO-2",
      orderValue: 250,
      status: "CLEARED",
    },
    {
      date: new Date(),
      clientName: "Demo Client 3",
      profileId: profiles[2 % profiles.length].id,
      orderId: "DEMO-3",
      orderValue: 150,
      status: "ACTIVE",
    },
  ];

  for (const o of demoOrders) {
    await prisma.order.upsert({
      where: { orderId: o.orderId },
      update: {},
      create: { ...o, isDemo: true },
    });
  }

  return NextResponse.json({ ok: true, profiles: profiles.length });
}

export async function DELETE() {
  // Wipe all demo-flagged rows in one click.
  await prisma.order.deleteMany({ where: { isDemo: true } });
  await prisma.expense.deleteMany({ where: { isDemo: true } });
  await prisma.withdrawal.deleteMany({ where: { isDemo: true } });
  return NextResponse.json({ ok: true });
}
