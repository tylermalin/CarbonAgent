import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  const total = await prisma.waitlistEntry.count();
  const foundingCreators = await prisma.waitlistEntry.count({
    where: { tier: "founding_creator" },
  });
  return NextResponse.json({ total, foundingCreators });
}
