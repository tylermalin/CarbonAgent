import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma";

// ─── Schemas ────────────────────────────────────────────────────────────────

const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(64).optional(),
  bio: z.string().max(500).optional(),
  websiteUrl: z.string().url().optional().nullable(),
  customDomain: z.string().max(253).optional().nullable(),
  socialLinks: z
    .object({
      twitter: z.string().max(64).optional().nullable(),
      instagram: z.string().max(64).optional().nullable(),
      youtube: z.string().max(64).optional().nullable(),
      tiktok: z.string().max(64).optional().nullable(),
      farcaster: z.string().max(64).optional().nullable(),
      lens: z.string().max(64).optional().nullable(),
    })
    .optional(),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatProfile(
  user: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
    role: string;
    createdAt: Date;
    updatedAt: Date;
    creatorProfile: {
      bio: string | null;
      websiteUrl: string | null;
      customDomain: string | null;
      twitterHandle: string | null;
      instagramHandle: string | null;
      youtubeHandle: string | null;
      tiktokHandle: string | null;
      farcasterHandle: string | null;
      lensHandle: string | null;
      isVerified: boolean;
      onChainProfileAddress: string | null;
    } | null;
    _count: { followers: number; following: number };
  },
) {
  const cp = user.creatorProfile;
  return {
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    role: user.role,
    bio: cp?.bio ?? null,
    websiteUrl: cp?.websiteUrl ?? null,
    customDomain: cp?.customDomain ?? null,
    isVerified: cp?.isVerified ?? false,
    onChainProfileAddress: cp?.onChainProfileAddress ?? null,
    socialLinks: {
      twitter: cp?.twitterHandle ?? null,
      instagram: cp?.instagramHandle ?? null,
      youtube: cp?.youtubeHandle ?? null,
      tiktok: cp?.tiktokHandle ?? null,
      farcaster: cp?.farcasterHandle ?? null,
      lens: cp?.lensHandle ?? null,
    },
    followerCount: user._count.followers,
    followingCount: user._count.following,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

const creatorInclude = {
  creatorProfile: true,
  _count: { select: { followers: true, following: true } },
} as const;

// ─── Routes ─────────────────────────────────────────────────────────────────

export const creatorRoutes: FastifyPluginAsync = async (app) => {
  /**
   * GET /api/creators
   * List creator profiles with pagination.
   */
  app.get("/", async (req, reply) => {
    const parsed = paginationSchema.safeParse(req.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { page, limit } = parsed.data;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: { role: "creator" },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: creatorInclude,
      }),
      prisma.user.count({ where: { role: "creator" } }),
    ]);

    return reply.send({
      data: users.map(formatProfile),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  });

  /**
   * GET /api/creators/:username
   * Get a creator profile by username.
   */
  app.get<{ Params: { username: string } }>("/:username", async (req, reply) => {
    const user = await prisma.user.findUnique({
      where: { username: req.params.username },
      include: creatorInclude,
    });

    if (!user) {
      return reply.status(404).send({ error: "NOT_FOUND", message: "Creator not found." });
    }

    return reply.send({ data: formatProfile(user) });
  });

  /**
   * PATCH /api/creators/me
   * Update the authenticated user's creator profile.
   * Creates a CreatorProfile row if one doesn't exist yet.
   */
  app.patch("/me", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { displayName, bio, websiteUrl, customDomain, socialLinks } = parsed.data;

    // Check custom domain uniqueness if provided
    if (customDomain) {
      const taken = await prisma.creatorProfile.findFirst({
        where: { customDomain, NOT: { userId } },
      });
      if (taken) {
        return reply.status(409).send({ error: "DOMAIN_TAKEN", message: "That custom domain is already in use." });
      }
    }

    // Update user's displayName if provided
    const userUpdate = displayName ? prisma.user.update({ where: { id: userId }, data: { displayName } }) : null;

    // Upsert creator profile
    const profileUpsert = prisma.creatorProfile.upsert({
      where: { userId },
      create: {
        userId,
        bio,
        websiteUrl,
        customDomain,
        twitterHandle: socialLinks?.twitter,
        instagramHandle: socialLinks?.instagram,
        youtubeHandle: socialLinks?.youtube,
        tiktokHandle: socialLinks?.tiktok,
        farcasterHandle: socialLinks?.farcaster,
        lensHandle: socialLinks?.lens,
      },
      update: {
        ...(bio !== undefined && { bio }),
        ...(websiteUrl !== undefined && { websiteUrl }),
        ...(customDomain !== undefined && { customDomain }),
        ...(socialLinks?.twitter !== undefined && { twitterHandle: socialLinks.twitter }),
        ...(socialLinks?.instagram !== undefined && { instagramHandle: socialLinks.instagram }),
        ...(socialLinks?.youtube !== undefined && { youtubeHandle: socialLinks.youtube }),
        ...(socialLinks?.tiktok !== undefined && { tiktokHandle: socialLinks.tiktok }),
        ...(socialLinks?.farcaster !== undefined && { farcasterHandle: socialLinks.farcaster }),
        ...(socialLinks?.lens !== undefined && { lensHandle: socialLinks.lens }),
      },
    });

    await Promise.all([userUpdate, profileUpsert].filter(Boolean));

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: creatorInclude,
    });

    return reply.send({ data: formatProfile(user) });
  });

  /**
   * PUT /api/creators/me/avatar
   * Upload / update avatar URL for the authenticated user.
   * Accepts a JSON body with { avatarUrl }. A future iteration
   * would accept multipart uploads and store to object storage.
   */
  app.put("/me/avatar", { onRequest: [app.authenticate] }, async (req, reply) => {
    const schema = z.object({ avatarUrl: z.string().url() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const userId = (req.user as { sub: string }).sub;
    const user = await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: parsed.data.avatarUrl },
      include: creatorInclude,
    });

    return reply.send({ data: formatProfile(user) });
  });
};
