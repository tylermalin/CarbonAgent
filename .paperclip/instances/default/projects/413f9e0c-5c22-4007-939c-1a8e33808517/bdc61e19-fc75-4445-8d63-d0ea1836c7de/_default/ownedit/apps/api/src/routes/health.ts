import type { FastifyPluginAsync } from "fastify";

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async () => {
    return {
      status: "ok",
      service: "ownedit-api",
      timestamp: new Date().toISOString(),
    };
  });

  app.get("/ready", async () => {
    // TODO: add DB/Redis readiness checks
    return { status: "ready" };
  });
};
