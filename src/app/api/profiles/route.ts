export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const profiles = await prisma.profile.findMany({
    orderBy: { id: "asc" },
    include: { orders: true, expenses: true },
  });
  return NextResponse.json({ profiles });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) return NextResponse.json({ error: "Name required" }, { status: 400 });

  try {
    const profile = await prisma.profile.create({ data: { name } });
    return NextResponse.json({ profile }, { status: 201 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to create profile";
    if (msg.includes("Unique"))
      return NextResponse.json({ error: "Profile name already exists" }, { status: 409 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
