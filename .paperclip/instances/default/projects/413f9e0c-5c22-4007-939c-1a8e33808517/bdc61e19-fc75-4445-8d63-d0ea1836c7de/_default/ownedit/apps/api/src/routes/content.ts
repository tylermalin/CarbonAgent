import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { getAnthropic } from "../lib/anthropic";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAuthUserId(req: { user: unknown }): string {
  return (req.user as { sub: string }).sub;
}

// ─── Channel prompts ──────────────────────────────────────────────────────────

const CHANNEL_INSTRUCTIONS: Record<string, string> = {
  blog: "Write a long-form blog post with a clear headline, introduction, well-structured body sections, and a conclusion. Use markdown formatting.",
  twitter:
    "Write a Twitter/X thread. Number each tweet (1/, 2/, ...). Each tweet must be ≤280 characters. Use hooks, line breaks for readability, and end with a strong CTA.",
  linkedin:
    "Write a LinkedIn post. Use a strong opening hook (no 'I am excited' clichés), short paragraphs, strategic line breaks, relevant hashtags at the end. Professional but human tone.",
  email:
    "Write an email newsletter with a compelling subject line on the first line (prefix with 'Subject: '), then a greeting, engaging body sections, and a clear CTA. Plain conversational tone.",
  instagram:
    "Write an Instagram caption. Start with an attention-grabbing first line, tell a micro-story or share a tip, include a question to boost engagement, then relevant hashtags (up to 30). Keep under 2200 characters.",
  script:
    "Write a short-form video script (YouTube Shorts / TikTok / Reels). Include: Hook (first 3 seconds), Main content (clear steps or story), CTA. Mark each section. Keep total runtime under 60 seconds when spoken at ~150 wpm.",
};

const TONE_SUFFIX: Record<string, string> = {
  professional: "Use a polished, authoritative, professional tone.",
  casual: "Use a friendly, casual, conversational tone.",
  witty: "Use a witty, playful, slightly humorous tone.",
  inspirational: "Use an uplifting, motivational, inspirational tone.",
  educational: "Use a clear, informative, educational tone — like explaining to a smart beginner.",
};

// ─── Schemas ──────────────────────────────────────────────────────────────────

const channelEnum = z.enum(["blog", "twitter", "linkedin", "email", "instagram", "script"]);
const toneEnum = z.enum(["professional", "casual", "witty", "inspirational", "educational"]);

const generateDraftSchema = z.object({
  topic: z.string().min(3).max(500),
  channel: channelEnum.optional().default("blog"),
  tone: toneEnum.optional().default("professional"),
  context: z.string().max(1000).optional(), // extra context / brand voice notes
});

const repurposeSchema = z.object({
  draftId: z.string().optional(),
  sourceBody: z.string().min(10).max(20000).optional(),
  targetChannels: z.array(channelEnum).min(1).max(5),
  tone: toneEnum.optional().default("professional"),
});

const updateDraftSchema = z.object({
  title: z.string().max(300).optional(),
  body: z.string().max(50000).optional(),
  tone: z.string().max(100).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
});

const schedulePostSchema = z.object({
  draftId: z.string().optional(),
  title: z.string().max(300).optional(),
  body: z.string().max(50000).optional(),
  channel: channelEnum.optional().default("blog"),
  scheduledAt: z.string().datetime(),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  channel: channelEnum.optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
});

// ─── Routes ───────────────────────────────────────────────────────────────────

export const contentRoutes: FastifyPluginAsync = async (app) => {
  /**
   * POST /api/content/drafts/generate
   * Generate a new draft using Claude AI.
   */
  app.post("/drafts/generate", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);

    const parsed = generateDraftSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { topic, channel, tone, context } = parsed.data;

    const channelInstruction = CHANNEL_INSTRUCTIONS[channel];
    const toneInstruction = TONE_SUFFIX[tone];

    const systemPrompt = [
      "You are an expert content creator and copywriter helping creators produce high-quality content for their audience.",
      channelInstruction,
      toneInstruction,
      "Return only the content — no meta-commentary, no 'Here is your post:' preamble.",
    ]
      .filter(Boolean)
      .join(" ");

    const userPrompt = context
      ? `Topic: ${topic}\n\nAdditional context / brand voice notes:\n${context}`
      : `Topic: ${topic}`;

    let generatedBody: string;
    try {
      const anthropic = getAnthropic();
      const message = await anthropic.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 2048,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      });

      const block = message.content[0];
      if (block.type !== "text") {
        throw new Error("Unexpected response type from AI.");
      }
      generatedBody = block.text;
    } catch (err) {
      app.log.error(err, "AI draft generation failed");
      return reply.status(502).send({
        error: "AI_ERROR",
        message: "Failed to generate draft. Please try again.",
      });
    }

    // Extract a title from the first line if it looks like a heading
    let title: string | undefined;
    const firstLine = generatedBody.split("\n")[0]?.trim() ?? "";
    if (firstLine.startsWith("#")) {
      title = firstLine.replace(/^#+\s*/, "");
    } else if (channel === "email" && firstLine.startsWith("Subject:")) {
      title = firstLine.replace(/^Subject:\s*/i, "");
    }

    const draft = await prisma.contentDraft.create({
      data: {
        creatorId: userId,
        title,
        body: generatedBody,
        channel,
        tone,
        status: "draft",
      },
    });

    return reply.status(201).send({ data: draft });
  });

  /**
   * POST /api/content/drafts/repurpose
   * Repurpose existing content into one or more target channels using AI.
   */
  app.post("/drafts/repurpose", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);

    const parsed = repurposeSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { draftId, sourceBody, targetChannels, tone } = parsed.data;

    if (!draftId && !sourceBody) {
      return reply.status(400).send({
        error: "VALIDATION_ERROR",
        message: "Provide either draftId or sourceBody.",
      });
    }

    let resolvedSourceBody = sourceBody;
    let resolvedDraftId = draftId;

    if (draftId) {
      const sourceDraft = await prisma.contentDraft.findUnique({ where: { id: draftId } });
      if (!sourceDraft) {
        return reply.status(404).send({ error: "NOT_FOUND", message: "Source draft not found." });
      }
      if (sourceDraft.creatorId !== userId) {
        return reply.status(403).send({ error: "FORBIDDEN", message: "Not your draft." });
      }
      resolvedSourceBody = sourceDraft.body;
    }

    const toneInstruction = TONE_SUFFIX[tone];

    const repurposed: Array<{ channel: string; draft: object }> = [];

    for (const targetChannel of targetChannels) {
      const channelInstruction = CHANNEL_INSTRUCTIONS[targetChannel];

      const systemPrompt = [
        "You are an expert content strategist who adapts existing content for different platforms.",
        "Repurpose the provided content for the target platform.",
        channelInstruction,
        toneInstruction,
        "Return only the repurposed content — no meta-commentary.",
      ]
        .filter(Boolean)
        .join(" ");

      const userPrompt = `Original content:\n\n${resolvedSourceBody}`;

      let generatedBody: string;
      try {
        const anthropic = getAnthropic();
        const message = await anthropic.messages.create({
          model: "claude-sonnet-4-6",
          max_tokens: 2048,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        });

        const block = message.content[0];
        if (block.type !== "text") {
          throw new Error("Unexpected response type from AI.");
        }
        generatedBody = block.text;
      } catch (err) {
        app.log.error(err, `AI repurpose failed for channel ${targetChannel}`);
        continue;
      }

      const draft = await prisma.contentDraft.create({
        data: {
          creatorId: userId,
          body: generatedBody,
          channel: targetChannel,
          tone,
          status: "draft",
          sourceId: resolvedDraftId ?? null,
          sourceBody: resolvedDraftId ? undefined : resolvedSourceBody,
        },
      });

      repurposed.push({ channel: targetChannel, draft });
    }

    return reply.status(201).send({ data: repurposed });
  });

  /**
   * GET /api/content/drafts
   * List drafts for the authenticated creator.
   */
  app.get("/drafts", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);

    const parsed = paginationSchema.safeParse(req.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }
    const { page, limit, channel, status } = parsed.data;

    const where = {
      creatorId: userId,
      ...(channel ? { channel } : {}),
      ...(status ? { status } : {}),
    };

    const [drafts, total] = await Promise.all([
      prisma.contentDraft.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          title: true,
          channel: true,
          tone: true,
          status: true,
          sourceId: true,
          createdAt: true,
          updatedAt: true,
          // omit body for list view to keep payload small
        },
      }),
      prisma.contentDraft.count({ where }),
    ]);

    return reply.send({
      data: drafts,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  });

  /**
   * GET /api/content/drafts/:draftId
   * Get a single draft (full body).
   */
  app.get<{ Params: { draftId: string } }>(
    "/drafts/:draftId",
    { onRequest: [app.authenticate] },
    async (req, reply) => {
      const userId = getAuthUserId(req);
      const draft = await prisma.contentDraft.findUnique({ where: { id: req.params.draftId } });
      if (!draft) return reply.status(404).send({ error: "NOT_FOUND", message: "Draft not found." });
      if (draft.creatorId !== userId) {
        return reply.status(403).send({ error: "FORBIDDEN", message: "Not your draft." });
      }
      return reply.send({ data: draft });
    },
  );

  /**
   * PATCH /api/content/drafts/:draftId
   * Update a draft (title, body, tone, status).
   */
  app.patch<{ Params: { draftId: string } }>(
    "/drafts/:draftId",
    { onRequest: [app.authenticate] },
    async (req, reply) => {
      const userId = getAuthUserId(req);
      const draft = await prisma.contentDraft.findUnique({ where: { id: req.params.draftId } });
      if (!draft) return reply.status(404).send({ error: "NOT_FOUND", message: "Draft not found." });
      if (draft.creatorId !== userId) {
        return reply.status(403).send({ error: "FORBIDDEN", message: "Not your draft." });
      }

      const parsed = updateDraftSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
      }

      const updated = await prisma.contentDraft.update({
        where: { id: req.params.draftId },
        data: parsed.data,
      });

      return reply.send({ data: updated });
    },
  );

  /**
   * DELETE /api/content/drafts/:draftId
   * Delete a draft.
   */
  app.delete<{ Params: { draftId: string } }>(
    "/drafts/:draftId",
    { onRequest: [app.authenticate] },
    async (req, reply) => {
      const userId = getAuthUserId(req);
      const draft = await prisma.contentDraft.findUnique({ where: { id: req.params.draftId } });
      if (!draft) return reply.status(404).send({ error: "NOT_FOUND", message: "Draft not found." });
      if (draft.creatorId !== userId) {
        return reply.status(403).send({ error: "FORBIDDEN", message: "Not your draft." });
      }

      await prisma.contentDraft.delete({ where: { id: req.params.draftId } });
      return reply.status(204).send();
    },
  );

  // ── Scheduling ────────────────────────────────────────────────────────────

  /**
   * POST /api/content/schedule
   * Schedule a post for publishing.
   */
  app.post("/schedule", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);

    const parsed = schedulePostSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { draftId, title, body, channel, scheduledAt } = parsed.data;

    let resolvedBody = body;
    let resolvedTitle = title;
    let resolvedChannel = channel;

    if (draftId) {
      const draft = await prisma.contentDraft.findUnique({ where: { id: draftId } });
      if (!draft) return reply.status(404).send({ error: "NOT_FOUND", message: "Draft not found." });
      if (draft.creatorId !== userId) {
        return reply.status(403).send({ error: "FORBIDDEN", message: "Not your draft." });
      }
      resolvedBody = body ?? draft.body;
      resolvedTitle = title ?? draft.title ?? undefined;
      resolvedChannel = channel ?? draft.channel;
    }

    if (!resolvedBody) {
      return reply.status(400).send({
        error: "VALIDATION_ERROR",
        message: "Provide body or a valid draftId.",
      });
    }

    const scheduledDate = new Date(scheduledAt);
    if (scheduledDate <= new Date()) {
      return reply.status(400).send({
        error: "VALIDATION_ERROR",
        message: "scheduledAt must be a future date.",
      });
    }

    const post = await prisma.scheduledPost.create({
      data: {
        creatorId: userId,
        draftId: draftId ?? null,
        title: resolvedTitle ?? null,
        body: resolvedBody,
        channel: resolvedChannel,
        scheduledAt: scheduledDate,
        status: "pending",
      },
    });

    return reply.status(201).send({ data: post });
  });

  /**
   * GET /api/content/schedule
   * List scheduled posts for the authenticated creator.
   */
  app.get("/schedule", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = getAuthUserId(req);

    const querySchema = z.object({
      page: z.coerce.number().int().positive().optional().default(1),
      limit: z.coerce.number().int().min(1).max(100).optional().default(20),
      status: z.enum(["pending", "published", "failed", "cancelled"]).optional(),
    });

    const parsed = querySchema.safeParse(req.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }
    const { page, limit, status } = parsed.data;

    const where = {
      creatorId: userId,
      ...(status ? { status } : {}),
    };

    const [posts, total] = await Promise.all([
      prisma.scheduledPost.findMany({
        where,
        orderBy: { scheduledAt: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.scheduledPost.count({ where }),
    ]);

    return reply.send({
      data: posts,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  });

  /**
   * DELETE /api/content/schedule/:postId
   * Cancel a scheduled post.
   */
  app.delete<{ Params: { postId: string } }>(
    "/schedule/:postId",
    { onRequest: [app.authenticate] },
    async (req, reply) => {
      const userId = getAuthUserId(req);
      const post = await prisma.scheduledPost.findUnique({ where: { id: req.params.postId } });
      if (!post) return reply.status(404).send({ error: "NOT_FOUND", message: "Scheduled post not found." });
      if (post.creatorId !== userId) {
        return reply.status(403).send({ error: "FORBIDDEN", message: "Not your scheduled post." });
      }
      if (post.status !== "pending") {
        return reply.status(400).send({
          error: "INVALID_STATE",
          message: `Cannot cancel a post with status '${post.status}'.`,
        });
      }

      await prisma.scheduledPost.update({
        where: { id: req.params.postId },
        data: { status: "cancelled" },
      });

      return reply.status(204).send();
    },
  );
};
