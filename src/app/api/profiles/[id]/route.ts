export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  if (!Number.isFinite(id))
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) return NextResponse.json({ error: "Name required" }, { status: 400 });

  try {
    const profile = await prisma.profile.update({ where: { id }, data: { name } });
    return NextResponse.json({ profile });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to update profile";
    if (msg.includes("Record to update not found"))
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    if (msg.includes("Unique"))
      return NextResponse.json({ error: "Profile name already exists" }, { status: 409 });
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
    await prisma.profile.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to delete profile";
    if (msg.includes("Record to delete does not exist"))
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
