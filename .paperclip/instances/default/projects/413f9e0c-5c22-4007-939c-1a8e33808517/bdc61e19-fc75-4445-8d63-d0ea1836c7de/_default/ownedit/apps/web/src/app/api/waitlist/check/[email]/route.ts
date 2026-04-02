import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: { email: string } }
) {
  const email = decodeURIComponent(params.email).toLowerCase();
  const entry = await prisma.waitlistEntry.findUnique({
    where: { email },
    select: { referralCode: true, tier: true, position: true },
  });
  if (!entry) return NextResponse.json({ registered: false });
  return NextResponse.json({ registered: true, ...entry });
}
