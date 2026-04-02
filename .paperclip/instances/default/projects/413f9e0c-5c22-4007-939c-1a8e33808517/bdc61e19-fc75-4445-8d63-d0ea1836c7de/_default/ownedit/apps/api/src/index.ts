import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import { healthRoutes } from "./routes/health";
import { authRoutes } from "./routes/auth";
import { creatorRoutes } from "./routes/creators";
import { audienceRoutes } from "./routes/audience";
import { monetizationRoutes } from "./routes/monetization";
import { webhookRoutes } from "./routes/webhooks";
import { contentRoutes } from "./routes/content";
import { web3Routes } from "./routes/web3";
import { waitlistRoutes } from "./routes/waitlist";

const app = Fastify({
  logger: {
    level: process.env.LOG_LEVEL ?? "info",
    transport:
      process.env.NODE_ENV !== "production"
        ? { target: "pino-pretty" }
        : undefined,
  },
});

// Extend FastifyInstance with authenticate decorator type
declare module "fastify" {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

async function bootstrap() {
  // ── Security plugins ──────────────────────────────────────────────────────
  await app.register(helmet);
  await app.register(rateLimit, {
    global: true,
    max: 60,
    timeWindow: "1 minute",
  });
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN ?? "http://localhost:3000",
    credentials: true,
  });

  // ── JWT ───────────────────────────────────────────────────────────────────
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret === "change-me-in-production") {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET must be set to a strong secret in production.");
    }
    app.log.warn("JWT_SECRET is not set or is using the default value. This is insecure for production.");
  }

  await app.register(jwt, {
    secret: jwtSecret ?? "dev-jwt-secret-do-not-use-in-production",
  });

  // Decorate app with authenticate hook for protected routes
  app.decorate("authenticate", async function (request, reply) {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.status(401).send({ error: "UNAUTHORIZED", message: "Missing or invalid access token." });
    }
  });

  // ── Routes ────────────────────────────────────────────────────────────────
  await app.register(healthRoutes, { prefix: "/health" });
  await app.register(authRoutes, { prefix: "/api/auth" });
  await app.register(creatorRoutes, { prefix: "/api/creators" });
  await app.register(audienceRoutes, { prefix: "/api/audience" });
  await app.register(monetizationRoutes, { prefix: "/api/monetization" });
  await app.register(webhookRoutes, { prefix: "/api/webhooks" });
  await app.register(contentRoutes, { prefix: "/api/content" });
  await app.register(web3Routes, { prefix: "/api/web3" });
  await app.register(waitlistRoutes, { prefix: "/api/waitlist" });

  // ── Start ─────────────────────────────────────────────────────────────────
  const port = Number(process.env.API_PORT ?? 4000);
  const host = process.env.API_HOST ?? "0.0.0.0";

  await app.listen({ port, host });
  app.log.info(`OwnedIt API listening on http://${host}:${port}`);
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
