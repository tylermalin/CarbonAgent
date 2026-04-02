import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: { code: string } }
) {
  const entry = await prisma.waitlistEntry.findUnique({
    where: { referralCode: params.code.toUpperCase() },
    select: {
      referralCode: true,
      firstName: true,
      tier: true,
      position: true,
      _count: { select: { referrals: true } },
    },
  });

  if (!entry) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const referralCount = entry._count.referrals;
  const nextTierAt = referralCount < 3 ? 3 : referralCount < 7 ? 7 : null;
  return NextResponse.json({
    referralCode: entry.referralCode,
    firstName: entry.firstName,
    tier: entry.tier,
    position: entry.position,
    referralCount,
    nextTierAt,
    spotsUntilNextTier: nextTierAt ? nextTierAt - referralCount : 0,
  });
}
