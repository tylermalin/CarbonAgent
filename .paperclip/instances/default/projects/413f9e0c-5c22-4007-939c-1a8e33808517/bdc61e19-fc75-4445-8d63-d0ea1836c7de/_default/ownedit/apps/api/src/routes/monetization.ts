import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { ethers } from "ethers";
import { prisma } from "../lib/prisma";
import { getStripe } from "../lib/stripe";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function assertCreator(role: string, reply: Parameters<FastifyPluginAsync>[0]["reply"] extends infer R ? R : never) {
  if (role !== "creator" && role !== "admin") {
    reply.status(403).send({ error: "FORBIDDEN", message: "Only creators can perform this action." });
    return false;
  }
  return true;
}

function getAuthUserId(req: { user: unknown }): string {
  return (req.user as { sub: string }).sub;
}

// ─── Schemas ─────────────────────────────────────────────────────────────────

const createTierSchema = z.object({
  name: z.string().min(1).max(64),
  description: z.string().max(500).optional(),
  priceMonthly: z.number().int().min(0),
  priceYearly: z.number().int().min(0).optional(),
  perks: z.array(z.string().max(200)).max(20).optional().default([]),
  sortOrder: z.number().int().min(0).optional().default(0),
});

const updateTierSchema = createTierSchema.partial().extend({
  isActive: z.boolean().optional(),
});

const createTipSchema = z.object({
  creatorId: z.string(),
  amount: z.number().int().min(100), // minimum $1.00
  message: z.string().max(500).optional(),
});

const createTokenGateSchema = z.object({
  name: z.string().min(1).max(64),
  contractAddress: z.string().regex(/^0x[0-9a-fA-F]{40}$/, "Must be a valid EVM address"),
  chainId: z.number().int().positive().optional().default(1),
  tokenType: z.enum(["ERC20", "ERC721", "ERC1155"]).optional().default("ERC721"),
  minBalance: z.string().optional().default("1"),
  tierId: z.string().optional(),
});

const subscribeTierSchema = z.object({
  tierId: z.string(),
  interval: z.enum(["monthly", "yearly"]).optional().default("monthly"),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

// ─── Minimal ERC ABI for balance checks ──────────────────────────────────────

const ERC20_BALANCE_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
];
const ERC721_BALANCE_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
];
const ERC1155_BALANCE_ABI = [
  "function balanceOf(address account, uint256 id) view returns (uint256)",
];

const RPC_BY_CHAIN: Record<number, string> = {
  1: "https://cloudflare-eth.com",
  137: "https://polygon-rpc.com",
  8453: "https://mainnet.base.org",
};

// ─── Routes ──────────────────────────────────────────────────────────────────

export const monetizationRoutes: FastifyPluginAsync = async (app) => {
  // ── Subscription Tiers ───────────────────────────────────────────────────

  /**
   * GET /api/monetization/tiers
   * List tiers for a creator (public). Requires ?creatorId or ?username query.
   */
  app.get("/tiers", async (req, reply) => {
    const schema = z.object({
      creatorId: z.string().optional(),
      username: z.string().optional(),
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }
    const { creatorId, username } = parsed.data;
    if (!creatorId && !username) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: "Provide creatorId or username." });
    }

    let resolvedCreatorId = creatorId;
    if (username && !creatorId) {
      const user = await prisma.user.findUnique({ where: { username }, select: { id: true } });
      if (!user) return reply.status(404).send({ error: "NOT_FOUND", message: "Creator not found." });
      resolvedCreatorId = user.id;
    }

    const tiers = await prisma.subscriptionTier.findMany({
      where: { creatorId: resolvedCreatorId!, isActive: true },
      orderBy: { sortOrder: "asc" },
    });

    return reply.send({ data: tiers });
  });

  /**
   * POST /api/monetization/tiers
   * Create a subscription tier (creator only).
   */
  app.post("/tiers", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true } });
    if (!assertCreator(user.role, reply as never)) return;

    const parsed = createTierSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { name, description, priceMonthly, priceYearly, perks, sortOrder } = parsed.data;

    const tier = await prisma.subscriptionTier.create({
      data: {
        creatorId: userId,
        name,
        description,
        priceMonthly,
        priceYearly,
        perks,
        sortOrder,
      },
    });

    return reply.status(201).send({ data: tier });
  });

  /**
   * PATCH /api/monetization/tiers/:tierId
   * Update a subscription tier (creator owner only).
   */
  app.patch<{ Params: { tierId: string } }>(
    "/tiers/:tierId",
    { onRequest: [app.authenticate] },
    async (req, reply) => {
      const userId = getAuthUserId(req);
      const tier = await prisma.subscriptionTier.findUnique({ where: { id: req.params.tierId } });
      if (!tier) return reply.status(404).send({ error: "NOT_FOUND", message: "Tier not found." });
      if (tier.creatorId !== userId) {
        return reply.status(403).send({ error: "FORBIDDEN", message: "Not your tier." });
      }

      const parsed = updateTierSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
      }

      const updated = await prisma.subscriptionTier.update({
        where: { id: req.params.tierId },
        data: parsed.data,
      });

      return reply.send({ data: updated });
    },
  );

  /**
   * DELETE /api/monetization/tiers/:tierId
   * Soft-delete a tier by setting isActive = false.
   */
  app.delete<{ Params: { tierId: string } }>(
    "/tiers/:tierId",
    { onRequest: [app.authenticate] },
    async (req, reply) => {
      const userId = getAuthUserId(req);
      const tier = await prisma.subscriptionTier.findUnique({ where: { id: req.params.tierId } });
      if (!tier) return reply.status(404).send({ error: "NOT_FOUND", message: "Tier not found." });
      if (tier.creatorId !== userId) {
        return reply.status(403).send({ error: "FORBIDDEN", message: "Not your tier." });
      }

      await prisma.subscriptionTier.update({
        where: { id: req.params.tierId },
        data: { isActive: false },
      });

      return reply.status(204).send();
    },
  );

  // ── Subscriptions ────────────────────────────────────────────────────────

  /**
   * POST /api/monetization/subscribe
   * Initiate or resume a Stripe subscription. Returns a Stripe Checkout URL.
   * For free tiers, creates a Subscription record directly.
   */
  app.post("/subscribe", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);
    const parsed = subscribeTierSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { tierId, interval } = parsed.data;
    const tier = await prisma.subscriptionTier.findUnique({ where: { id: tierId } });
    if (!tier || !tier.isActive) {
      return reply.status(404).send({ error: "NOT_FOUND", message: "Subscription tier not found." });
    }

    // Prevent self-subscription
    if (tier.creatorId === userId) {
      return reply.status(400).send({ error: "INVALID_REQUEST", message: "You cannot subscribe to your own tiers." });
    }

    // Check for existing active subscription
    const existing = await prisma.subscription.findUnique({
      where: { subscriberId_tierId: { subscriberId: userId, tierId } },
    });
    if (existing && existing.status === "active") {
      return reply.status(409).send({ error: "ALREADY_SUBSCRIBED", message: "Already subscribed to this tier." });
    }

    // Free tier: create directly
    if (tier.priceMonthly === 0) {
      const sub = await prisma.subscription.upsert({
        where: { subscriberId_tierId: { subscriberId: userId, tierId } },
        create: {
          subscriberId: userId,
          tierId,
          creatorId: tier.creatorId,
          status: "active",
          interval: "monthly",
        },
        update: { status: "active", cancelAtPeriodEnd: false },
      });
      return reply.status(201).send({ data: sub });
    }

    // Paid tier: create Stripe Checkout session
    const stripe = getStripe();
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true, username: true },
    });

    const stripePriceId =
      interval === "yearly" ? tier.stripePriceIdYearly : tier.stripePriceIdMonthly;

    if (!stripePriceId) {
      return reply.status(400).send({
        error: "NOT_CONFIGURED",
        message: `This tier does not have a Stripe price configured for ${interval} billing.`,
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      customer_email: user.email,
      line_items: [{ price: stripePriceId, quantity: 1 }],
      success_url: `${process.env.APP_URL ?? "http://localhost:3000"}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.APP_URL ?? "http://localhost:3000"}/subscription/cancel`,
      metadata: {
        subscriberId: userId,
        tierId,
        creatorId: tier.creatorId,
        interval,
      },
    });

    return reply.status(201).send({ data: { checkoutUrl: session.url, sessionId: session.id } });
  });

  /**
   * GET /api/monetization/my-subscriptions
   * List the authenticated user's active subscriptions.
   */
  app.get("/my-subscriptions", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);
    const subs = await prisma.subscription.findMany({
      where: { subscriberId: userId, status: { in: ["active", "trialing", "past_due"] } },
      include: { tier: true },
      orderBy: { createdAt: "desc" },
    });
    return reply.send({ data: subs });
  });

  /**
   * GET /api/monetization/subscribers
   * List subscribers for the authenticated creator.
   */
  app.get("/subscribers", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);
    const parsed = paginationSchema.safeParse(req.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }
    const { page, limit } = parsed.data;

    const [subs, total] = await Promise.all([
      prisma.subscription.findMany({
        where: { creatorId: userId, status: "active" },
        include: {
          subscriber: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          tier: { select: { id: true, name: true, priceMonthly: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.subscription.count({ where: { creatorId: userId, status: "active" } }),
    ]);

    return reply.send({
      data: subs,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  });

  /**
   * DELETE /api/monetization/subscriptions/:subscriptionId
   * Cancel a subscription at period end.
   */
  app.delete<{ Params: { subscriptionId: string } }>(
    "/subscriptions/:subscriptionId",
    { onRequest: [app.authenticate] },
    async (req, reply) => {
      const userId = getAuthUserId(req);
      const sub = await prisma.subscription.findUnique({ where: { id: req.params.subscriptionId } });
      if (!sub) return reply.status(404).send({ error: "NOT_FOUND", message: "Subscription not found." });
      if (sub.subscriberId !== userId) {
        return reply.status(403).send({ error: "FORBIDDEN", message: "Not your subscription." });
      }

      if (sub.stripeSubscriptionId) {
        const stripe = getStripe();
        await stripe.subscriptions.update(sub.stripeSubscriptionId, { cancel_at_period_end: true });
      }

      const updated = await prisma.subscription.update({
        where: { id: sub.id },
        data: { cancelAtPeriodEnd: true },
      });

      return reply.send({ data: updated });
    },
  );

  // ── Tips ─────────────────────────────────────────────────────────────────

  /**
   * POST /api/monetization/tips
   * Create a tip (one-time Stripe PaymentIntent).
   */
  app.post("/tips", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);
    const parsed = createTipSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { creatorId, amount, message } = parsed.data;
    if (creatorId === userId) {
      return reply.status(400).send({ error: "INVALID_REQUEST", message: "You cannot tip yourself." });
    }

    const creator = await prisma.user.findUnique({ where: { id: creatorId }, select: { role: true } });
    if (!creator || creator.role !== "creator") {
      return reply.status(404).send({ error: "NOT_FOUND", message: "Creator not found." });
    }

    const stripe = getStripe();

    // Create Stripe PaymentIntent
    const intent = await stripe.paymentIntents.create({
      amount,
      currency: "usd",
      metadata: { senderId: userId, creatorId, message: message ?? "" },
      automatic_payment_methods: { enabled: true },
    });

    // Create tip record in pending state
    const tip = await prisma.tip.create({
      data: {
        senderId: userId,
        creatorId,
        amount,
        message,
        stripePaymentIntentId: intent.id,
        status: "pending",
      },
    });

    return reply.status(201).send({
      data: {
        tipId: tip.id,
        clientSecret: intent.client_secret,
      },
    });
  });

  /**
   * GET /api/monetization/tips/received
   * List tips received by the authenticated creator.
   */
  app.get("/tips/received", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);
    const parsed = paginationSchema.safeParse(req.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }
    const { page, limit } = parsed.data;

    const [tips, total] = await Promise.all([
      prisma.tip.findMany({
        where: { creatorId: userId, status: "succeeded" },
        include: {
          sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.tip.count({ where: { creatorId: userId, status: "succeeded" } }),
    ]);

    return reply.send({
      data: tips,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  });

  // ── Token Gates ──────────────────────────────────────────────────────────

  /**
   * POST /api/monetization/token-gates
   * Create a token gate rule (creator only).
   */
  app.post("/token-gates", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true } });
    if (!assertCreator(user.role, reply as never)) return;

    const parsed = createTokenGateSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { name, contractAddress, chainId, tokenType, minBalance, tierId } = parsed.data;

    // Validate tierId belongs to this creator if provided
    if (tierId) {
      const tier = await prisma.subscriptionTier.findUnique({ where: { id: tierId } });
      if (!tier || tier.creatorId !== userId) {
        return reply.status(404).send({ error: "NOT_FOUND", message: "Tier not found or not yours." });
      }
    }

    const gate = await prisma.tokenGate.create({
      data: {
        creatorId: userId,
        name,
        contractAddress: contractAddress.toLowerCase(),
        chainId,
        tokenType,
        minBalance,
        tierId,
      },
    });

    return reply.status(201).send({ data: gate });
  });

  /**
   * GET /api/monetization/token-gates
   * List token gates for the authenticated creator.
   */
  app.get("/token-gates", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);
    const gates = await prisma.tokenGate.findMany({
      where: { creatorId: userId },
      orderBy: { createdAt: "desc" },
    });
    return reply.send({ data: gates });
  });

  /**
   * DELETE /api/monetization/token-gates/:gateId
   * Delete a token gate.
   */
  app.delete<{ Params: { gateId: string } }>(
    "/token-gates/:gateId",
    { onRequest: [app.authenticate] },
    async (req, reply) => {
      const userId = getAuthUserId(req);
      const gate = await prisma.tokenGate.findUnique({ where: { id: req.params.gateId } });
      if (!gate) return reply.status(404).send({ error: "NOT_FOUND", message: "Token gate not found." });
      if (gate.creatorId !== userId) {
        return reply.status(403).send({ error: "FORBIDDEN", message: "Not your token gate." });
      }

      await prisma.tokenGate.delete({ where: { id: req.params.gateId } });
      return reply.status(204).send();
    },
  );

  /**
   * POST /api/monetization/token-gates/:gateId/verify
   * Check if the caller's connected wallet satisfies the token gate.
   */
  app.post<{ Params: { gateId: string } }>(
    "/token-gates/:gateId/verify",
    { onRequest: [app.authenticate] },
    async (req, reply) => {
      const userId = getAuthUserId(req);
      const gate = await prisma.tokenGate.findUnique({ where: { id: req.params.gateId } });
      if (!gate) return reply.status(404).send({ error: "NOT_FOUND", message: "Token gate not found." });

      // Find primary wallet for caller
      const wallet = await prisma.walletConnection.findFirst({
        where: { userId, chainId: gate.chainId, isPrimary: true },
      });
      const walletAddress = wallet?.address;

      if (!walletAddress) {
        return reply.send({ data: { passes: false, reason: "No connected wallet for this chain." } });
      }

      const rpcUrl = RPC_BY_CHAIN[gate.chainId];
      if (!rpcUrl) {
        return reply.send({ data: { passes: false, reason: `Chain ${gate.chainId} not supported for verification.` } });
      }

      try {
        const provider = new ethers.JsonRpcProvider(rpcUrl);
        let balance: bigint;

        if (gate.tokenType === "ERC1155") {
          const contract = new ethers.Contract(gate.contractAddress, ERC1155_BALANCE_ABI, provider);
          // For ERC1155, minBalance encodes tokenId as "tokenId:amount" or just tokenId
          const [tokenId] = gate.minBalance.split(":");
          balance = await contract.balanceOf(walletAddress, BigInt(tokenId ?? "0"));
        } else {
          const abi = gate.tokenType === "ERC20" ? ERC20_BALANCE_ABI : ERC721_BALANCE_ABI;
          const contract = new ethers.Contract(gate.contractAddress, abi, provider);
          balance = await contract.balanceOf(walletAddress);
        }

        const required = BigInt(gate.minBalance.split(":")[0] ?? "1");
        const passes = balance >= required;

        return reply.send({
          data: {
            passes,
            balance: balance.toString(),
            required: required.toString(),
            walletAddress,
          },
        });
      } catch (err) {
        app.log.error(err, "Token gate verification failed");
        return reply.status(502).send({
          error: "VERIFICATION_FAILED",
          message: "Could not verify token balance. Try again later.",
        });
      }
    },
  );

  // ── Revenue Dashboard ────────────────────────────────────────────────────

  /**
   * GET /api/monetization/revenue
   * Creator revenue summary: subscription MRR, total tips, subscriber count.
   */
  app.get("/revenue", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true } });
    if (!assertCreator(user.role, reply as never)) return;

    const schema = z.object({
      since: z.string().datetime().optional(),
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const since = parsed.data.since ? new Date(parsed.data.since) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [activeSubs, tipsAgg, subsByTier] = await Promise.all([
      prisma.subscription.findMany({
        where: { creatorId: userId, status: "active" },
        include: { tier: { select: { priceMonthly: true, name: true } } },
      }),
      prisma.tip.aggregate({
        where: { creatorId: userId, status: "succeeded", createdAt: { gte: since } },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.subscription.groupBy({
        by: ["tierId"],
        where: { creatorId: userId, status: "active" },
        _count: { id: true },
      }),
    ]);

    const mrr = activeSubs.reduce((sum, s) => sum + s.tier.priceMonthly, 0);
    const totalTips = tipsAgg._sum.amount ?? 0;
    const tipCount = tipsAgg._count;
    const subscriberCount = activeSubs.length;

    const tierBreakdown = await Promise.all(
      subsByTier.map(async (row) => {
        const tier = await prisma.subscriptionTier.findUnique({
          where: { id: row.tierId },
          select: { name: true, priceMonthly: true },
        });
        return {
          tierId: row.tierId,
          tierName: tier?.name ?? "Unknown",
          subscriberCount: row._count.id,
          mrr: (tier?.priceMonthly ?? 0) * row._count.id,
        };
      }),
    );

    return reply.send({
      data: {
        mrr,
        totalTipsSince: totalTips,
        tipCount,
        subscriberCount,
        tierBreakdown,
        sinceDate: since.toISOString(),
      },
    });
  });

  // ── Payouts / Stripe Connect ─────────────────────────────────────────────

  /**
   * POST /api/monetization/payouts/connect
   * Initiate Stripe Connect Express onboarding for a creator.
   */
  app.post("/payouts/connect", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { role: true, email: true, stripeConnect: true },
    });
    if (!assertCreator(user.role, reply as never)) return;

    const stripe = getStripe();

    let stripeAccountId: string;

    if (user.stripeConnect) {
      stripeAccountId = user.stripeConnect.stripeAccountId;
    } else {
      const account = await stripe.accounts.create({
        type: "express",
        email: user.email,
        metadata: { creatorId: userId },
      });
      stripeAccountId = account.id;
      await prisma.stripeConnect.create({
        data: {
          creatorId: userId,
          stripeAccountId,
          status: "pending",
        },
      });
    }

    const accountLink = await stripe.accountLinks.create({
      account: stripeAccountId,
      refresh_url: `${process.env.APP_URL ?? "http://localhost:3000"}/dashboard/payouts?refresh=1`,
      return_url: `${process.env.APP_URL ?? "http://localhost:3000"}/dashboard/payouts?connected=1`,
      type: "account_onboarding",
    });

    return reply.status(201).send({ data: { onboardingUrl: accountLink.url } });
  });

  /**
   * GET /api/monetization/payouts/status
   * Get the creator's Stripe Connect account status.
   */
  app.get("/payouts/status", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);
    const connect = await prisma.stripeConnect.findUnique({ where: { creatorId: userId } });
    if (!connect) {
      return reply.send({ data: { connected: false } });
    }

    const stripe = getStripe();
    const account = await stripe.accounts.retrieve(connect.stripeAccountId);

    // Sync status from Stripe
    const chargesEnabled = account.charges_enabled;
    const payoutsEnabled = account.payouts_enabled;
    const detailsSubmitted = account.details_submitted;

    await prisma.stripeConnect.update({
      where: { creatorId: userId },
      data: {
        chargesEnabled,
        payoutsEnabled,
        detailsSubmitted,
        status: chargesEnabled && payoutsEnabled ? "active" : detailsSubmitted ? "restricted" : "pending",
      },
    });

    return reply.send({
      data: {
        connected: true,
        stripeAccountId: connect.stripeAccountId,
        chargesEnabled,
        payoutsEnabled,
        detailsSubmitted,
        status: connect.status,
      },
    });
  });
};
