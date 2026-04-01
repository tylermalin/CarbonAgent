import type { FastifyPluginAsync } from "fastify";
import type { PaginationQuery } from "@ownedit/types";

export const creatorRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Querystring: PaginationQuery }>("/", async (_req, reply) => {
    // TODO: query Prisma for creators list
    return reply.status(501).send({ error: "NOT_IMPLEMENTED", message: "Creators list not yet wired to DB" });
  });

  app.get<{ Params: { id: string } }>("/:id", async (_req, reply) => {
    // TODO: query Prisma for creator profile
    return reply.status(501).send({ error: "NOT_IMPLEMENTED", message: "Creator profile not yet wired to DB" });
  });
};
