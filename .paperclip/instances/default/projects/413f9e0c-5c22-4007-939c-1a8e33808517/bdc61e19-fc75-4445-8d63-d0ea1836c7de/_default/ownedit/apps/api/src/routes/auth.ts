import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import type { LoginRequest, RegisterRequest } from "@ownedit/types";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const registerSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(32),
  displayName: z.string().min(1).max(64),
  password: z.string().min(8),
  role: z.enum(["creator", "fan"]).optional().default("fan"),
});

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post<{ Body: LoginRequest }>("/login", async (req, reply) => {
    const body = loginSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: body.error.message });
    }
    // TODO: implement real auth with Prisma + bcrypt + JWT
    return reply.status(501).send({ error: "NOT_IMPLEMENTED", message: "Auth not yet wired to DB" });
  });

  app.post<{ Body: RegisterRequest }>("/register", async (req, reply) => {
    const body = registerSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: body.error.message });
    }
    // TODO: implement registration
    return reply.status(501).send({ error: "NOT_IMPLEMENTED", message: "Registration not yet wired to DB" });
  });

  app.post("/refresh", async (_req, reply) => {
    // TODO: implement token refresh
    return reply.status(501).send({ error: "NOT_IMPLEMENTED", message: "Token refresh not yet implemented" });
  });
};
