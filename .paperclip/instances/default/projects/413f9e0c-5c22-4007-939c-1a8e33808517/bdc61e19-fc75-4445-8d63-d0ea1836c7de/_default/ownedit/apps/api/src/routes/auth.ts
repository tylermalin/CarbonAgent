import type { FastifyPluginAsync } from "fastify";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { generateRefreshToken, revokeRefreshToken, verifyEthSignature } from "../lib/auth";

// Short-lived OAuth state store to prevent CSRF (RFC 6749 §10.12).
// Each state is valid for 10 minutes and consumed on first use.
const oauthStateStore = new Map<string, { provider: string; expiresAt: number }>();
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

const BCRYPT_ROUNDS = 12;
const ACCESS_TOKEN_TTL = 3600; // 1 hour
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

// ─── Schemas ────────────────────────────────────────────────────────────────

const registerSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_-]+$/, "Username may only contain letters, numbers, hyphens, and underscores"),
  displayName: z.string().min(1).max(64),
  password: z.string().min(8),
  role: z.enum(["creator", "fan"]).optional().default("fan"),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const walletAuthSchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address"),
  message: z.string().min(1),
  signature: z.string().min(1),
  chainId: z.number().int().positive().optional().default(1),
});

const oauthCallbackSchema = z.object({
  code: z.string().min(1),
  state: z.string().optional(),
});

// ─── Helper ─────────────────────────────────────────────────────────────────

async function issueTokens(
  app: Parameters<FastifyPluginAsync>[0],
  userId: string,
): Promise<{ accessToken: string; refreshToken: string; expiresIn: number }> {
  const accessToken = app.jwt.sign({ sub: userId }, { expiresIn: ACCESS_TOKEN_TTL });

  const refreshToken = generateRefreshToken();
  await prisma.refreshToken.create({
    data: {
      userId,
      token: refreshToken,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    },
  });

  return { accessToken, refreshToken, expiresIn: ACCESS_TOKEN_TTL };
}

function sanitizeUser(user: { id: string; email: string; username: string; displayName: string; avatarUrl: string | null; role: string; createdAt: Date; updatedAt: Date }) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

// ─── Routes ─────────────────────────────────────────────────────────────────

export const authRoutes: FastifyPluginAsync = async (app) => {
  /**
   * POST /api/auth/register
   * Create a new user account with email + password.
   */
  app.post("/register", { config: { rateLimit: { max: 10, timeWindow: "15 minutes" } } }, async (req, reply) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { email, username, displayName, password, role } = parsed.data;

    const [emailTaken, usernameTaken] = await Promise.all([
      prisma.user.findUnique({ where: { email } }),
      prisma.user.findUnique({ where: { username } }),
    ]);

    if (emailTaken) {
      return reply.status(409).send({ error: "EMAIL_TAKEN", message: "An account with that email already exists." });
    }
    if (usernameTaken) {
      return reply.status(409).send({ error: "USERNAME_TAKEN", message: "That username is already taken." });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await prisma.user.create({
      data: { email, username, displayName, passwordHash, role },
    });

    // Auto-create creator profile for creator accounts
    if (role === "creator") {
      await prisma.creatorProfile.create({ data: { userId: user.id } });
    }

    const tokens = await issueTokens(app, user.id);
    return reply.status(201).send({ user: sanitizeUser(user), ...tokens });
  });

  /**
   * POST /api/auth/login
   * Login with email + password.
   */
  app.post("/login", { config: { rateLimit: { max: 10, timeWindow: "15 minutes" } } }, async (req, reply) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.passwordHash) {
      // Use constant-time comparison placeholder to avoid timing attacks
      await bcrypt.compare(password, "$2a$12$placeholder.hash.for.timing.safety.only.xxxxxxxxxx");
      return reply.status(401).send({ error: "INVALID_CREDENTIALS", message: "Invalid email or password." });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return reply.status(401).send({ error: "INVALID_CREDENTIALS", message: "Invalid email or password." });
    }

    const tokens = await issueTokens(app, user.id);
    return reply.send({ user: sanitizeUser(user), ...tokens });
  });

  /**
   * POST /api/auth/refresh
   * Exchange a refresh token for a new access + refresh token pair.
   */
  app.post("/refresh", async (req, reply) => {
    const parsed = refreshSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { refreshToken: oldToken } = parsed.data;
    const existing = await prisma.refreshToken.findUnique({ where: { token: oldToken } });

    if (!existing || existing.expiresAt < new Date()) {
      if (existing) await prisma.refreshToken.delete({ where: { id: existing.id } });
      return reply.status(401).send({ error: "INVALID_REFRESH_TOKEN", message: "Refresh token is invalid or expired." });
    }

    await prisma.refreshToken.delete({ where: { id: existing.id } });

    const user = await prisma.user.findUnique({ where: { id: existing.userId } });
    if (!user) {
      return reply.status(401).send({ error: "USER_NOT_FOUND", message: "User no longer exists." });
    }

    const tokens = await issueTokens(app, user.id);
    return reply.send(tokens);
  });

  /**
   * POST /api/auth/logout
   * Revoke a refresh token.
   */
  app.post("/logout", async (req, reply) => {
    const parsed = refreshSchema.safeParse(req.body);
    if (parsed.success) {
      await revokeRefreshToken(parsed.data.refreshToken);
    }
    return reply.status(204).send();
  });

  /**
   * POST /api/auth/wallet
   * Authenticate (or register) using an Ethereum wallet signature (sign-in with Ethereum / SIWE pattern).
   * The client must sign a predictable message containing the wallet address and a nonce.
   */
  app.post("/wallet", async (req, reply) => {
    const parsed = walletAuthSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { address, message, signature, chainId } = parsed.data;

    const valid = await verifyEthSignature(message, signature, address);
    if (!valid) {
      return reply.status(401).send({ error: "INVALID_SIGNATURE", message: "Wallet signature verification failed." });
    }

    // Look up existing wallet connection
    let walletConnection = await prisma.walletConnection.findUnique({ where: { address: address.toLowerCase() } });

    let user;
    if (walletConnection) {
      user = await prisma.user.findUnique({ where: { id: walletConnection.userId } });
      if (!user) {
        return reply.status(404).send({ error: "USER_NOT_FOUND", message: "User not found." });
      }
    } else {
      // Create a new user account linked to this wallet
      const username = `wallet_${address.slice(2, 10).toLowerCase()}`;
      user = await prisma.user.create({
        data: {
          email: `${username}@wallet.ownedit.local`,
          username,
          displayName: `${address.slice(0, 6)}…${address.slice(-4)}`,
          role: "fan",
        },
      });
      walletConnection = await prisma.walletConnection.create({
        data: { userId: user.id, address: address.toLowerCase(), chainId, isPrimary: true },
      });
    }

    const tokens = await issueTokens(app, user.id);
    return reply.send({ user: sanitizeUser(user), ...tokens });
  });

  /**
   * POST /api/auth/wallet/connect
   * Connect a wallet to an existing authenticated account.
   */
  app.post("/wallet/connect", { onRequest: [app.authenticate] }, async (req, reply) => {
    const parsed = walletAuthSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { address, message, signature, chainId } = parsed.data;
    const userId = (req.user as { sub: string }).sub;

    const valid = await verifyEthSignature(message, signature, address);
    if (!valid) {
      return reply.status(401).send({ error: "INVALID_SIGNATURE", message: "Wallet signature verification failed." });
    }

    const existing = await prisma.walletConnection.findUnique({ where: { address: address.toLowerCase() } });
    if (existing && existing.userId !== userId) {
      return reply.status(409).send({ error: "WALLET_TAKEN", message: "This wallet is already connected to another account." });
    }
    if (existing) {
      return reply.status(200).send({ message: "Wallet already connected.", wallet: existing });
    }

    // Check if user has a primary wallet; if not, mark this one primary
    const hasPrimary = await prisma.walletConnection.findFirst({ where: { userId, isPrimary: true } });
    const wallet = await prisma.walletConnection.create({
      data: { userId, address: address.toLowerCase(), chainId, isPrimary: !hasPrimary },
    });

    return reply.status(201).send({ wallet });
  });

  /**
   * GET /api/auth/oauth/:provider
   * Initiate OAuth flow for Google or Twitter/X.
   * Returns a redirect URL for the client to navigate to.
   */
  app.get<{ Params: { provider: string } }>("/oauth/:provider", async (req, reply) => {
    const { provider } = req.params;
    if (provider !== "google" && provider !== "twitter") {
      return reply.status(400).send({ error: "UNSUPPORTED_PROVIDER", message: "Supported providers: google, twitter" });
    }

    const oauthConfig: Record<string, { authUrl: string; clientIdEnv: string; scope: string }> = {
      google: {
        authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
        clientIdEnv: "GOOGLE_CLIENT_ID",
        scope: "openid email profile",
      },
      twitter: {
        authUrl: "https://twitter.com/i/oauth2/authorize",
        clientIdEnv: "TWITTER_CLIENT_ID",
        scope: "tweet.read users.read offline.access",
      },
    };

    const config = oauthConfig[provider];
    const clientId = process.env[config.clientIdEnv];
    const callbackUrl = `${process.env.API_BASE_URL ?? "http://localhost:4000"}/api/auth/oauth/${provider}/callback`;

    if (!clientId) {
      return reply.status(503).send({ error: "OAUTH_NOT_CONFIGURED", message: `${provider} OAuth is not configured on this instance.` });
    }

    const state = crypto.randomBytes(16).toString("hex");
    oauthStateStore.set(state, { provider, expiresAt: Date.now() + OAUTH_STATE_TTL_MS });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      response_type: "code",
      scope: config.scope,
      state,
    });

    return reply.send({ redirectUrl: `${config.authUrl}?${params.toString()}`, state });
  });

  /**
   * GET /api/auth/oauth/:provider/callback
   * OAuth callback handler — exchanges code for tokens, upserts user.
   */
  app.get<{ Params: { provider: string }; Querystring: { code?: string; state?: string; error?: string } }>(
    "/oauth/:provider/callback",
    async (req, reply) => {
      const { provider } = req.params;
      const { code, error, state } = req.query;

      if (error || !code) {
        return reply.status(400).send({ error: "OAUTH_DENIED", message: error ?? "OAuth flow was denied or cancelled." });
      }

      // Verify OAuth state to prevent CSRF attacks (RFC 6749 §10.12).
      const storedState = state ? oauthStateStore.get(state) : undefined;
      if (!storedState || storedState.expiresAt < Date.now() || storedState.provider !== provider) {
        if (state) oauthStateStore.delete(state);
        return reply.status(400).send({ error: "INVALID_STATE", message: "Invalid or expired OAuth state parameter." });
      }
      oauthStateStore.delete(state!); // one-time use

      const parsed = oauthCallbackSchema.safeParse(req.query);
      if (!parsed.success) {
        return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
      }

      // TODO: implement per-provider token exchange and user info fetch.
      // This requires GOOGLE_CLIENT_SECRET / TWITTER_CLIENT_SECRET in env.
      // For now return a descriptive 501 so the frontend knows the shape.
      return reply.status(501).send({
        error: "OAUTH_EXCHANGE_PENDING",
        message: `${provider} token exchange not yet implemented. Set ${provider.toUpperCase()}_CLIENT_SECRET and implement the exchange flow.`,
      });
    },
  );

  /**
   * GET /api/auth/me
   * Return the authenticated user's profile.
   */
  app.get("/me", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        creatorProfile: true,
        wallets: { where: { isPrimary: true }, take: 1 },
      },
    });

    if (!user) {
      return reply.status(404).send({ error: "USER_NOT_FOUND", message: "User not found." });
    }

    return reply.send({
      user: {
        ...sanitizeUser(user),
        walletAddress: user.wallets[0]?.address ?? null,
        creatorProfile: user.creatorProfile ?? null,
      },
    });
  });
};
