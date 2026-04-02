import { FastifyInstance } from "fastify";
import { z } from "zod";
import crypto from "crypto";
import { prisma } from "../lib/prisma";

const JoinSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).max(50).optional(),
  referralCode: z.string().optional(), // code of the person who referred this user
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

export async function waitlistRoutes(app: FastifyInstance) {
  // POST /api/waitlist/join — register on the waitlist
  app.post<{ Body: z.infer<typeof JoinSchema> }>("/join", { config: { rateLimit: { max: 10, timeWindow: "15 minutes" } } }, async (request, reply) => {
    const parsed = JoinSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "INVALID_INPUT", issues: parsed.error.issues });
    }

    const { email, firstName, referralCode: referredByCode } = parsed.data;

    // Check if already registered
    const existing = await prisma.waitlistEntry.findUnique({ where: { email } });
    if (existing) {
      const referralCount = await prisma.waitlistEntry.count({
        where: { referredBy: existing.referralCode },
      });
      return reply.status(200).send({
        alreadyRegistered: true,
        referralCode: existing.referralCode,
        referralCount,
        tier: existing.tier,
        position: existing.position,
      });
    }

    // Validate the referral code if provided
    let referrer = null;
    if (referredByCode) {
      referrer = await prisma.waitlistEntry.findUnique({
        where: { referralCode: referredByCode },
      });
      // Silently ignore invalid codes — don't block registration
    }

    // Generate unique referral code
    let myCode = generateReferralCode(email);
    let attempts = 0;
    while (attempts < 5) {
      const clash = await prisma.waitlistEntry.findUnique({ where: { referralCode: myCode } });
      if (!clash) break;
      myCode = generateReferralCode(email + attempts);
      attempts++;
    }

    if (attempts >= 5) {
      return reply.status(500).send({
        error: "SERVER_ERROR",
        message: "Could not generate a unique referral code. Please try again.",
      });
    }

    // Assign position (total count + 1)
    const position = (await prisma.waitlistEntry.count()) + 1;

    const entry = await prisma.waitlistEntry.create({
      data: {
        email,
        firstName: firstName ?? null,
        referralCode: myCode,
        referredBy: referrer ? referrer.referralCode : null,
        position,
        tier: "general",
        confirmedAt: new Date(), // auto-confirm for MVP
      },
    });

    // After creating, update the referrer's tier if they've crossed a threshold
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

    return reply.status(201).send({
      referralCode: entry.referralCode,
      position: entry.position,
      tier: entry.tier,
      referralCount: 0,
    });
  });

  // GET /api/waitlist/stats — public stats for social proof
  app.get("/stats", async (_request, reply) => {
    const total = await prisma.waitlistEntry.count();
    const foundingCreators = await prisma.waitlistEntry.count({
      where: { tier: "founding_creator" },
    });
    return reply.send({ total, foundingCreators });
  });

  // GET /api/waitlist/referral/:code — look up referral info (for share pages)
  app.get<{ Params: { code: string } }>("/referral/:code", async (request, reply) => {
    const { code } = request.params;
    const entry = await prisma.waitlistEntry.findUnique({
      where: { referralCode: code.toUpperCase() },
      select: {
        referralCode: true,
        firstName: true,
        tier: true,
        position: true,
        _count: { select: { referrals: true } },
      },
    });
    if (!entry) {
      return reply.status(404).send({ error: "NOT_FOUND" });
    }
    const referralCount = entry._count.referrals;
    const nextTierAt = referralCount < 3 ? 3 : referralCount < 7 ? 7 : null;
    return reply.send({
      referralCode: entry.referralCode,
      firstName: entry.firstName,
      tier: entry.tier,
      position: entry.position,
      referralCount,
      nextTierAt,
      spotsUntilNextTier: nextTierAt ? nextTierAt - referralCount : 0,
    });
  });

  // GET /api/waitlist/check/:email — check if an email is already on the list
  app.get<{ Params: { email: string } }>("/check/:email", async (request, reply) => {
    const email = decodeURIComponent(request.params.email).toLowerCase();
    const entry = await prisma.waitlistEntry.findUnique({
      where: { email },
      select: { referralCode: true, tier: true, position: true },
    });
    if (!entry) return reply.send({ registered: false });
    return reply.send({ registered: true, ...entry });
  });
}
