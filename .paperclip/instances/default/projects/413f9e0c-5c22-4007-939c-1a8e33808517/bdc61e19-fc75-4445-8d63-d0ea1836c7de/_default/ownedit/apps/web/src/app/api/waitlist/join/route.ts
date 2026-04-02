import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const JoinSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).max(50).optional(),
  walletType: z.string().min(1).max(50).optional(),
  primaryGoal: z.string().min(1).max(120).optional(),
  referralCode: z.string().optional(),
});

function generateReferralCode(email: string): string {
  const hash = crypto.createHash("sha256").update(email + Date.now()).digest("hex");
  return hash.slice(0, 8).toUpperCase();
}

function computeTier(referralCount: number): "general" | "early_beta" | "founding_creator" {
  if (referralCount >= 7) return "founding_creator";
  if (referralCount >= 3) return "early_beta";
  return "general";
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = JoinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { email, firstName, referralCode: rawReferralCode } = parsed.data;
  const referredByCode = rawReferralCode?.trim().toUpperCase();

  const existing = await prisma.waitlistEntry.findUnique({ where: { email } });
  if (existing) {
    const referralCount = await prisma.waitlistEntry.count({
      where: { referredBy: existing.referralCode },
    });
    return NextResponse.json({
      alreadyRegistered: true,
      referralCode: existing.referralCode,
      referralCount,
      tier: existing.tier,
      position: existing.position,
    });
  }

  let referrer = null;
  if (referredByCode) {
    referrer = await prisma.waitlistEntry.findUnique({
      where: { referralCode: referredByCode },
    });
  }

  let myCode = generateReferralCode(email);
  let attempts = 0;
  while (attempts < 5) {
    const clash = await prisma.waitlistEntry.findUnique({ where: { referralCode: myCode } });
    if (!clash) break;
    myCode = generateReferralCode(email + attempts);
    attempts++;
  }

  if (attempts >= 5) {
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Could not generate a unique referral code." },
      { status: 500 }
    );
  }

  const position = (await prisma.waitlistEntry.count()) + 1;

  const entry = await prisma.waitlistEntry.create({
    data: {
      email,
      firstName: firstName ?? null,
      referralCode: myCode,
      referredBy: referrer ? referrer.referralCode : null,
      position,
      tier: "general",
      confirmedAt: new Date(),
    },
  });

  if (referrer) {
    const newReferralCount = await prisma.waitlistEntry.count({
      where: { referredBy: referrer.referralCode },
    });
    const newTier = computeTier(newReferralCount);
    if (newTier !== referrer.tier) {
      await prisma.waitlistEntry.update({
        where: { id: referrer.id },
        data: { tier: newTier },
      });
    }
  }

  return NextResponse.json(
    {
      referralCode: entry.referralCode,
      position: entry.position,
      tier: entry.tier,
      referralCount: 0,
    },
    { status: 201 }
  );
}
