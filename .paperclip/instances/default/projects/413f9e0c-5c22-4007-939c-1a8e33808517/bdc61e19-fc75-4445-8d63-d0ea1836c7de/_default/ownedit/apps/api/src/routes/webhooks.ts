import type { FastifyPluginAsync } from "fastify";
import type Stripe from "stripe";
import { getStripe } from "../lib/stripe";
import { prisma } from "../lib/prisma";

// ─── Stripe Webhook Handler ───────────────────────────────────────────────────
//
// All Stripe events that affect subscription/tip state are handled here.
// Fastify must NOT parse the body before signature verification, so this route
// uses addContentTypeParser to receive the raw Buffer.

export const webhookRoutes: FastifyPluginAsync = async (app) => {
  // Wrap in a nested scoped plugin so addContentTypeParser does not bleed
  // into sibling or parent routes (avoids global JSON parser override).
  await app.register(async (scoped) => {
    // Register a raw body parser for Stripe's content-type
    scoped.addContentTypeParser(
      "application/json",
      { parseAs: "buffer" },
      (_req, body, done) => done(null, body),
    );

  /**
   * POST /api/webhooks/stripe
   * Verify Stripe signature and process relevant events.
   */
  scoped.post("/stripe", async (req, reply) => {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      app.log.error("STRIPE_WEBHOOK_SECRET is not configured.");
      return reply.status(500).send({ error: "SERVER_ERROR", message: "Webhook secret not configured." });
    }

    const sig = req.headers["stripe-signature"] as string;
    if (!sig) {
      return reply.status(400).send({ error: "BAD_REQUEST", message: "Missing stripe-signature header." });
    }

    let event: Stripe.Event;
    try {
      const stripe = getStripe();
      event = stripe.webhooks.constructEvent(req.body as Buffer, sig, webhookSecret);
    } catch (err) {
      app.log.warn(err, "Stripe webhook signature verification failed");
      return reply.status(400).send({ error: "INVALID_SIGNATURE", message: "Webhook signature mismatch." });
    }

    app.log.info({ eventType: event.type, eventId: event.id }, "Stripe webhook received");

    try {
      await handleStripeEvent(event);
    } catch (err) {
      app.log.error(err, `Failed to handle Stripe event ${event.type}`);
      // Return 200 so Stripe stops retrying for unhandled/unexpected errors;
      // idempotent re-processing is handled per-event below.
    }

    return reply.send({ received: true });
  });
  }); // end app.register scoped plugin
};

// ─── Event Handlers ───────────────────────────────────────────────────────────

async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed":
      await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
      break;

    case "customer.subscription.updated":
      await handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
      break;

    case "customer.subscription.deleted":
      await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
      break;

    case "invoice.payment_failed":
      await handleInvoicePaymentFailed(event.data.object as Stripe.Invoice);
      break;

    case "payment_intent.succeeded":
      await handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent);
      break;

    case "payment_intent.payment_failed":
      await handlePaymentIntentFailed(event.data.object as Stripe.PaymentIntent);
      break;

    case "account.updated":
      await handleAccountUpdated(event.data.object as Stripe.Account);
      break;

    default:
      // Unhandled event — log and ignore
      break;
  }
}

// ─── Checkout ─────────────────────────────────────────────────────────────────

async function handleCheckoutCompleted(session: Stripe.Checkout.Session): Promise<void> {
  if (session.mode !== "subscription") return;

  const { subscriberId, tierId, creatorId, interval } = session.metadata ?? {};
  if (!subscriberId || !tierId || !creatorId) return;

  const stripeSubscriptionId = session.subscription as string;
  const stripeCustomerId = session.customer as string;

  await prisma.subscription.upsert({
    where: { subscriberId_tierId: { subscriberId, tierId } },
    create: {
      subscriberId,
      tierId,
      creatorId,
      status: "active",
      stripeSubscriptionId,
      stripeCustomerId,
      interval: (interval as "monthly" | "yearly") ?? "monthly",
    },
    update: {
      status: "active",
      stripeSubscriptionId,
      stripeCustomerId,
      cancelAtPeriodEnd: false,
    },
  });
}

// ─── Subscription Lifecycle ───────────────────────────────────────────────────

async function handleSubscriptionUpdated(stripeSub: Stripe.Subscription): Promise<void> {
  const record = await prisma.subscription.findUnique({
    where: { stripeSubscriptionId: stripeSub.id },
  });
  if (!record) return;

  await prisma.subscription.update({
    where: { id: record.id },
    data: {
      status: mapStripeSubStatus(stripeSub.status),
      cancelAtPeriodEnd: stripeSub.cancel_at_period_end,
      currentPeriodStart: new Date(stripeSub.current_period_start * 1000),
      currentPeriodEnd: new Date(stripeSub.current_period_end * 1000),
    },
  });
}

async function handleSubscriptionDeleted(stripeSub: Stripe.Subscription): Promise<void> {
  await prisma.subscription.updateMany({
    where: { stripeSubscriptionId: stripeSub.id },
    data: { status: "canceled" },
  });
}

async function handleInvoicePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
  const stripeSubId = invoice.subscription as string | null;
  if (!stripeSubId) return;

  await prisma.subscription.updateMany({
    where: { stripeSubscriptionId: stripeSubId },
    data: { status: "past_due" },
  });
}

// ─── Tips ────────────────────────────────────────────────────────────────────

async function handlePaymentIntentSucceeded(intent: Stripe.PaymentIntent): Promise<void> {
  // Only update if this PaymentIntent belongs to a tip
  await prisma.tip.updateMany({
    where: { stripePaymentIntentId: intent.id },
    data: { status: "succeeded" },
  });
}

async function handlePaymentIntentFailed(intent: Stripe.PaymentIntent): Promise<void> {
  await prisma.tip.updateMany({
    where: { stripePaymentIntentId: intent.id },
    data: { status: "failed" },
  });
}

// ─── Stripe Connect ───────────────────────────────────────────────────────────

async function handleAccountUpdated(account: Stripe.Account): Promise<void> {
  const connect = await prisma.stripeConnect.findUnique({
    where: { stripeAccountId: account.id },
  });
  if (!connect) return;

  await prisma.stripeConnect.update({
    where: { stripeAccountId: account.id },
    data: {
      chargesEnabled: account.charges_enabled,
      payoutsEnabled: account.payouts_enabled,
      detailsSubmitted: account.details_submitted,
      status:
        account.charges_enabled && account.payouts_enabled
          ? "active"
          : account.details_submitted
            ? "restricted"
            : "pending",
    },
  });
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function mapStripeSubStatus(
  status: Stripe.Subscription.Status,
): "active" | "past_due" | "canceled" | "trialing" | "incomplete" {
  switch (status) {
    case "active":
      return "active";
    case "past_due":
      return "past_due";
    case "canceled":
      return "canceled";
    case "trialing":
      return "trialing";
    default:
      return "incomplete";
  }
}
