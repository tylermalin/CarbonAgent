import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { stringify as csvStringify } from "csv-stringify/sync";
import { prisma } from "../lib/prisma";

const paginationSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const audienceRoutes: FastifyPluginAsync = async (app) => {
  /**
   * GET /api/audience/followers
   * List followers for the authenticated creator.
   */
  app.get("/followers", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    const parsed = paginationSchema.safeParse(req.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { page, limit } = parsed.data;
    const skip = (page - 1) * limit;

    const [follows, total] = await Promise.all([
      prisma.follow.findMany({
        where: { followedId: userId },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          follower: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
              role: true,
              createdAt: true,
            },
          },
        },
      }),
      prisma.follow.count({ where: { followedId: userId } }),
    ]);

    return reply.send({
      data: follows.map((f) => ({ ...f.follower, followedAt: f.createdAt.toISOString() })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  });

  /**
   * GET /api/audience/following
   * List creators the authenticated user follows.
   */
  app.get("/following", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    const parsed = paginationSchema.safeParse(req.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { page, limit } = parsed.data;
    const skip = (page - 1) * limit;

    const [follows, total] = await Promise.all([
      prisma.follow.findMany({
        where: { followerId: userId },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          followed: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
              role: true,
              createdAt: true,
            },
          },
        },
      }),
      prisma.follow.count({ where: { followerId: userId } }),
    ]);

    return reply.send({
      data: follows.map((f) => ({ ...f.followed, followedAt: f.createdAt.toISOString() })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  });

  /**
   * POST /api/audience/follow/:username
   * Follow a creator by username.
   */
  app.post<{ Params: { username: string } }>("/follow/:username", { onRequest: [app.authenticate] }, async (req, reply) => {
    const followerId = (req.user as { sub: string }).sub;

    const target = await prisma.user.findUnique({ where: { username: req.params.username } });
    if (!target) {
      return reply.status(404).send({ error: "NOT_FOUND", message: "User not found." });
    }
    if (target.id === followerId) {
      return reply.status(400).send({ error: "CANNOT_FOLLOW_SELF", message: "You cannot follow yourself." });
    }

    const existing = await prisma.follow.findUnique({
      where: { followerId_followedId: { followerId, followedId: target.id } },
    });
    if (existing) {
      return reply.status(200).send({ message: "Already following." });
    }

    await prisma.follow.create({ data: { followerId, followedId: target.id } });
    return reply.status(201).send({ message: `Now following ${target.username}.` });
  });

  /**
   * DELETE /api/audience/follow/:username
   * Unfollow a creator by username.
   */
  app.delete<{ Params: { username: string } }>("/follow/:username", { onRequest: [app.authenticate] }, async (req, reply) => {
    const followerId = (req.user as { sub: string }).sub;

    const target = await prisma.user.findUnique({ where: { username: req.params.username } });
    if (!target) {
      return reply.status(404).send({ error: "NOT_FOUND", message: "User not found." });
    }

    await prisma.follow.deleteMany({ where: { followerId, followedId: target.id } });
    return reply.status(204).send();
  });

  /**
   * GET /api/audience/export
   * Export your full follower list as CSV (audience portability).
   * Returns a downloadable CSV file.
   */
  app.get("/export", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;

    const follows = await prisma.follow.findMany({
      where: { followedId: userId },
      orderBy: { createdAt: "desc" },
      include: {
        follower: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
            role: true,
            createdAt: true,
            wallets: { where: { isPrimary: true }, select: { address: true } },
          },
        },
      },
    });

    const rows = follows.map((f) => ({
      id: f.follower.id,
      username: f.follower.username,
      displayName: f.follower.displayName,
      email: f.follower.email,
      role: f.follower.role,
      walletAddress: f.follower.wallets[0]?.address ?? "",
      followedAt: f.createdAt.toISOString(),
      joinedAt: f.follower.createdAt.toISOString(),
    }));

    const csv = csvStringify(rows, {
      header: true,
      columns: ["id", "username", "displayName", "email", "role", "walletAddress", "followedAt", "joinedAt"],
    });

    reply.header("Content-Type", "text/csv");
    reply.header("Content-Disposition", `attachment; filename="ownedit-audience-export-${Date.now()}.csv"`);
    return reply.send(csv);
  });
};
