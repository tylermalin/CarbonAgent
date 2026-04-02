import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { ethers } from "ethers";
import { randomBytes } from "crypto";
import { prisma } from "../lib/prisma";
import CreatorStoreFactoryArtifact from "../../../../packages/contracts/artifacts/CreatorStoreFactory.json";

// ─── Chain registry ───────────────────────────────────────────────────────────

export const CHAINS: Record<number, { name: string; rpcUrl: string; blockExplorer: string }> = {
  1: {
    name: "Ethereum Mainnet",
    rpcUrl: process.env.ETH_RPC_URL ?? "https://cloudflare-eth.com",
    blockExplorer: "https://etherscan.io",
  },
  137: {
    name: "Polygon",
    rpcUrl: process.env.POLYGON_RPC_URL ?? "https://polygon-rpc.com",
    blockExplorer: "https://polygonscan.com",
  },
  8453: {
    name: "Base",
    rpcUrl: process.env.BASE_RPC_URL ?? "https://mainnet.base.org",
    blockExplorer: "https://basescan.org",
  },
  84532: {
    name: "Base Sepolia (testnet)",
    rpcUrl: process.env.BASE_SEPOLIA_RPC_URL ?? "https://sepolia.base.org",
    blockExplorer: "https://sepolia.basescan.org",
  },
  11155111: {
    name: "Ethereum Sepolia (testnet)",
    rpcUrl: process.env.SEPOLIA_RPC_URL ?? "https://rpc.sepolia.org",
    blockExplorer: "https://sepolia.etherscan.io",
  },
};

function getProvider(chainId: number): ethers.JsonRpcProvider {
  const chain = CHAINS[chainId];
  if (!chain) throw new Error(`Unsupported chain: ${chainId}`);
  return new ethers.JsonRpcProvider(chain.rpcUrl);
}

// ─── SIWE helpers ─────────────────────────────────────────────────────────────

const NONCE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function generateNonce(): string {
  return randomBytes(16).toString("hex");
}

/**
 * Parse key fields from an EIP-4361 SIWE message string.
 * We validate the nonce and address rather than re-implementing full spec parsing.
 */
function parseSiweMessage(message: string): {
  address: string | null;
  nonce: string | null;
  chainId: number | null;
  domain: string | null;
} {
  const addressMatch = message.match(/^(.*?)\n\n?(0x[a-fA-F0-9]{40})/m);
  const nonceMatch = message.match(/^Nonce:\s*(\S+)/m);
  const chainIdMatch = message.match(/^Chain ID:\s*(\d+)/m);
  const domainMatch = message.match(/^(.+?) wants you to sign in/);

  return {
    address: addressMatch?.[2] ?? null,
    nonce: nonceMatch?.[1] ?? null,
    chainId: chainIdMatch ? parseInt(chainIdMatch[1], 10) : null,
    domain: domainMatch?.[1] ?? null,
  };
}

// ─── Schemas ──────────────────────────────────────────────────────────────────

const siweVerifySchema = z.object({
  message: z.string().min(1),
  signature: z.string().min(1),
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address"),
});

const ensLinkSchema = z.object({
  ensName: z.string().min(3).max(253),
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address"),
  message: z.string().min(1),
  signature: z.string().min(1),
});

const createMembershipPassSchema = z.object({
  name: z.string().min(1).max(64),
  symbol: z.string().min(1).max(10),
  contractAddress: z.string().regex(/^0x[0-9a-fA-F]{40}$/, "Must be a valid EVM address"),
  chainId: z.number().int().positive().optional().default(1),
  tierId: z.string().optional(),
  maxSupply: z.number().int().positive().optional(),
  metadataUri: z.string().url().optional(),
});

const createAttestationSchema = z.object({
  creatorId: z.string(),
  attestorAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address"),
  attestationType: z.string().min(1).max(64),
  value: z.string().optional(),
  chainId: z.number().int().positive().optional().default(1),
  txHash: z.string().optional(),
  onChainUid: z.string().optional(),
  expiresAt: z.string().datetime().optional(),
  message: z.string().min(1),
  signature: z.string().min(1),
});

// ─── Routes ──────────────────────────────────────────────────────────────────

export const web3Routes: FastifyPluginAsync = async (app) => {
  // ── Chains ────────────────────────────────────────────────────────────────

  /**
   * GET /api/web3/chains
   * List supported chains and their metadata.
   */
  app.get("/chains", async (_req, reply) => {
    const chains = Object.entries(CHAINS).map(([chainId, info]) => ({
      chainId: Number(chainId),
      ...info,
    }));
    return reply.send({ data: chains });
  });

  // ── SIWE ──────────────────────────────────────────────────────────────────

  /**
   * POST /api/web3/siwe/nonce
   * Generate a fresh SIWE nonce. The client must include this nonce verbatim
   * in the EIP-4361 message it asks the user to sign.
   */
  app.post("/siwe/nonce", async (req, reply) => {
    const schema = z.object({ address: z.string().regex(/^0x[a-fA-F0-9]{40}$/).optional() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    // Purge stale nonces (best-effort, non-blocking)
    prisma.siweNonce.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => undefined);

    const nonce = generateNonce();
    const expiresAt = new Date(Date.now() + NONCE_TTL_MS);
    await prisma.siweNonce.create({
      data: { nonce, address: parsed.data.address?.toLowerCase(), expiresAt },
    });

    return reply.send({
      data: {
        nonce,
        expiresAt: expiresAt.toISOString(),
        issuedAt: new Date().toISOString(),
      },
    });
  });

  /**
   * POST /api/web3/siwe/verify
   * Verify a signed SIWE message. Signs the user in (or creates an account)
   * and returns access + refresh tokens. This is the canonical SIWE login endpoint.
   */
  app.post("/siwe/verify", async (req, reply) => {
    const parsed = siweVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { message, signature, address } = parsed.data;

    // 1. Verify signature
    let recoveredAddress: string;
    try {
      recoveredAddress = ethers.verifyMessage(message, signature);
    } catch {
      return reply.status(401).send({ error: "INVALID_SIGNATURE", message: "Could not recover address from signature." });
    }

    if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
      return reply.status(401).send({ error: "INVALID_SIGNATURE", message: "Signature does not match the provided address." });
    }

    // 2. Parse and validate nonce from message
    const { nonce, chainId } = parseSiweMessage(message);
    if (!nonce) {
      return reply.status(400).send({ error: "INVALID_MESSAGE", message: "Could not extract nonce from SIWE message." });
    }

    const storedNonce = await prisma.siweNonce.findUnique({ where: { nonce } });
    if (!storedNonce) {
      return reply.status(401).send({ error: "INVALID_NONCE", message: "Nonce not found or already used." });
    }
    if (storedNonce.usedAt) {
      return reply.status(401).send({ error: "NONCE_REPLAYED", message: "This nonce has already been used." });
    }
    if (storedNonce.expiresAt < new Date()) {
      await prisma.siweNonce.delete({ where: { nonce } }).catch(() => undefined);
      return reply.status(401).send({ error: "NONCE_EXPIRED", message: "Nonce has expired. Request a new one." });
    }
    if (storedNonce.address && storedNonce.address !== address.toLowerCase()) {
      return reply.status(401).send({ error: "NONCE_ADDRESS_MISMATCH", message: "Nonce was issued for a different address." });
    }

    // 3. Mark nonce as used
    await prisma.siweNonce.update({ where: { nonce }, data: { usedAt: new Date() } });

    // 4. Upsert wallet → user
    const normalizedAddress = address.toLowerCase();
    const resolvedChainId = chainId ?? 1;

    let walletConnection = await prisma.walletConnection.findUnique({ where: { address: normalizedAddress } });
    let user;

    if (walletConnection) {
      user = await prisma.user.findUnique({ where: { id: walletConnection.userId } });
      if (!user) {
        return reply.status(404).send({ error: "USER_NOT_FOUND", message: "User not found." });
      }
    } else {
      const username = `wallet_${normalizedAddress.slice(2, 10)}`;
      user = await prisma.user.create({
        data: {
          email: `${username}@wallet.ownedit.local`,
          username,
          displayName: `${address.slice(0, 6)}…${address.slice(-4)}`,
          role: "fan",
        },
      });
      walletConnection = await prisma.walletConnection.create({
        data: { userId: user.id, address: normalizedAddress, chainId: resolvedChainId, isPrimary: true },
      });
    }

    // 5. Issue tokens
    const accessToken = app.jwt.sign({ sub: user.id }, { expiresIn: 3600 });
    const refreshToken = randomBytes(40).toString("hex");
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshToken,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    return reply.send({
      data: {
        userId: user.id,
        address: normalizedAddress,
        chainId: resolvedChainId,
        accessToken,
        refreshToken,
        expiresIn: 3600,
      },
    });
  });

  // ── ENS / on-chain profile resolution ────────────────────────────────────

  /**
   * GET /api/web3/resolve/ens/:ensName
   * Forward-resolve an ENS name to an Ethereum address plus standard text records.
   * Resolution is done against mainnet (chain 1) regardless of the caller's chain.
   */
  app.get<{ Params: { ensName: string } }>("/resolve/ens/:ensName", async (req, reply) => {
    const { ensName } = req.params;
    if (!ensName.endsWith(".eth") && !ensName.includes(".")) {
      return reply.status(400).send({ error: "INVALID_ENS_NAME", message: "ENS name must contain a TLD (e.g. .eth)." });
    }

    try {
      const provider = getProvider(1);
      const [address, resolver] = await Promise.all([
        provider.resolveName(ensName),
        provider.getResolver(ensName),
      ]);

      if (!address) {
        return reply.status(404).send({ error: "ENS_NOT_FOUND", message: `${ensName} does not resolve to an address.` });
      }

      // Fetch common text records in parallel
      const textKeys = ["avatar", "url", "description", "com.twitter", "com.github", "org.telegram"];
      const textValues = resolver
        ? await Promise.all(textKeys.map((k) => resolver.getText(k).catch(() => null)))
        : textKeys.map(() => null);

      const texts = Object.fromEntries(textKeys.map((k, i) => [k, textValues[i]]));

      return reply.send({
        data: {
          ensName,
          address,
          texts,
        },
      });
    } catch (err) {
      app.log.error(err, "ENS resolution failed");
      return reply.status(502).send({ error: "RESOLUTION_FAILED", message: "ENS resolution failed. Try again later." });
    }
  });

  /**
   * GET /api/web3/resolve/address/:address
   * Reverse-resolve an Ethereum address to its primary ENS name plus text records.
   */
  app.get<{ Params: { address: string } }>("/resolve/address/:address", async (req, reply) => {
    const { address } = req.params;
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return reply.status(400).send({ error: "INVALID_ADDRESS", message: "Must be a valid 0x Ethereum address." });
    }

    try {
      const provider = getProvider(1);
      const ensName = await provider.lookupAddress(address);

      if (!ensName) {
        return reply.send({ data: { address, ensName: null, texts: {} } });
      }

      const resolver = await provider.getResolver(ensName);
      const textKeys = ["avatar", "url", "description", "com.twitter", "com.github"];
      const textValues = resolver
        ? await Promise.all(textKeys.map((k) => resolver.getText(k).catch(() => null)))
        : textKeys.map(() => null);

      const texts = Object.fromEntries(textKeys.map((k, i) => [k, textValues[i]]));

      return reply.send({ data: { address, ensName, texts } });
    } catch (err) {
      app.log.error(err, "Reverse ENS resolution failed");
      return reply.status(502).send({ error: "RESOLUTION_FAILED", message: "Reverse ENS resolution failed. Try again later." });
    }
  });

  /**
   * POST /api/web3/creators/me/ens
   * Link a verified ENS name to the authenticated creator's profile.
   * The caller must sign a message with the wallet that owns the ENS name.
   */
  app.post("/creators/me/ens", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    const parsed = ensLinkSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { ensName, address, message, signature } = parsed.data;

    // Verify signature from the wallet
    let recoveredAddress: string;
    try {
      recoveredAddress = ethers.verifyMessage(message, signature);
    } catch {
      return reply.status(401).send({ error: "INVALID_SIGNATURE", message: "Could not recover address from signature." });
    }
    if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
      return reply.status(401).send({ error: "INVALID_SIGNATURE", message: "Signature does not match address." });
    }

    // Verify the caller's wallet is connected to their account
    const wallet = await prisma.walletConnection.findUnique({ where: { address: address.toLowerCase() } });
    if (!wallet || wallet.userId !== userId) {
      return reply.status(403).send({
        error: "WALLET_NOT_CONNECTED",
        message: "This wallet address is not connected to your account. Connect it first via /api/auth/wallet/connect.",
      });
    }

    // Resolve ENS name and confirm it points to the caller's address
    try {
      const provider = getProvider(1);
      const resolvedAddress = await provider.resolveName(ensName);
      if (!resolvedAddress || resolvedAddress.toLowerCase() !== address.toLowerCase()) {
        return reply.status(400).send({
          error: "ENS_MISMATCH",
          message: `${ensName} does not resolve to ${address}. Update your ENS record first.`,
        });
      }
    } catch (err) {
      app.log.error(err, "ENS verification failed during link");
      return reply.status(502).send({ error: "ENS_RESOLUTION_FAILED", message: "Could not verify ENS resolution. Try again." });
    }

    // Check uniqueness
    const existing = await prisma.creatorProfile.findFirst({
      where: { ensName, NOT: { userId } },
    });
    if (existing) {
      return reply.status(409).send({ error: "ENS_TAKEN", message: "This ENS name is already linked to another creator." });
    }

    const profile = await prisma.creatorProfile.upsert({
      where: { userId },
      create: { userId, ensName, onChainProfileAddress: address.toLowerCase() },
      update: { ensName, onChainProfileAddress: address.toLowerCase() },
    });

    return reply.send({ data: { ensName: profile.ensName, onChainProfileAddress: profile.onChainProfileAddress } });
  });

  // ── NFT Membership Passes ─────────────────────────────────────────────────

  /**
   * POST /api/web3/membership-passes
   * Register an existing ERC-721 contract as a membership pass for a creator tier.
   * The contract must be deployed externally; this records its address and metadata.
   */
  app.post("/membership-passes", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true } });
    if (user.role !== "creator" && user.role !== "admin") {
      return reply.status(403).send({ error: "FORBIDDEN", message: "Only creators can register membership passes." });
    }

    const parsed = createMembershipPassSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const { name, symbol, contractAddress, chainId, tierId, maxSupply, metadataUri } = parsed.data;

    if (!CHAINS[chainId]) {
      return reply.status(400).send({ error: "UNSUPPORTED_CHAIN", message: `Chain ${chainId} is not supported.` });
    }

    // Validate tierId belongs to this creator if provided
    if (tierId) {
      const tier = await prisma.subscriptionTier.findUnique({ where: { id: tierId } });
      if (!tier || tier.creatorId !== userId) {
        return reply.status(404).send({ error: "NOT_FOUND", message: "Tier not found or not yours." });
      }
    }

    // Validate the contract has a balanceOf function (basic ERC-721 check)
    const ERC721_ABI = ["function balanceOf(address owner) view returns (uint256)", "function name() view returns (string)", "function symbol() view returns (string)"];
    try {
      const provider = getProvider(chainId);
      const contract = new ethers.Contract(contractAddress, ERC721_ABI, provider);
      await contract.balanceOf(ethers.ZeroAddress);
    } catch {
      return reply.status(400).send({
        error: "CONTRACT_VALIDATION_FAILED",
        message: "Could not verify contract at the given address. Ensure it is a deployed ERC-721 contract.",
      });
    }

    const pass = await prisma.nftMembershipPass.create({
      data: {
        creatorId: userId,
        name,
        symbol,
        contractAddress: contractAddress.toLowerCase(),
        chainId,
        tierId,
        maxSupply,
        metadataUri,
      },
    });

    return reply.status(201).send({ data: pass });
  });

  /**
   * GET /api/web3/membership-passes
   * List membership passes for the authenticated creator, or by creatorId/username query.
   */
  app.get("/membership-passes", async (req, reply) => {
    const schema = z.object({
      creatorId: z.string().optional(),
      username: z.string().optional(),
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    let creatorId = parsed.data.creatorId;

    if (!creatorId && parsed.data.username) {
      const user = await prisma.user.findUnique({ where: { username: parsed.data.username }, select: { id: true } });
      if (!user) return reply.status(404).send({ error: "NOT_FOUND", message: "Creator not found." });
      creatorId = user.id;
    }

    if (!creatorId) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: "Provide creatorId or username." });
    }

    const passes = await prisma.nftMembershipPass.findMany({
      where: { creatorId, isActive: true },
      orderBy: { createdAt: "desc" },
    });

    return reply.send({ data: passes });
  });

  /**
   * GET /api/web3/membership-passes/my
   * List membership passes owned by the authenticated creator.
   */
  app.get("/membership-passes/my", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    const passes = await prisma.nftMembershipPass.findMany({
      where: { creatorId: userId },
      include: { tier: { select: { id: true, name: true, priceMonthly: true } } },
      orderBy: { createdAt: "desc" },
    });
    return reply.send({ data: passes });
  });

  /**
   * DELETE /api/web3/membership-passes/:passId
   * Soft-delete (deactivate) a membership pass.
   */
  app.delete<{ Params: { passId: string } }>(
    "/membership-passes/:passId",
    { onRequest: [app.authenticate] },
    async (req, reply) => {
      const userId = (req.user as { sub: string }).sub;
      const pass = await prisma.nftMembershipPass.findUnique({ where: { id: req.params.passId } });
      if (!pass) return reply.status(404).send({ error: "NOT_FOUND", message: "Membership pass not found." });
      if (pass.creatorId !== userId) {
        return reply.status(403).send({ error: "FORBIDDEN", message: "Not your membership pass." });
      }
      await prisma.nftMembershipPass.update({ where: { id: pass.id }, data: { isActive: false } });
      return reply.status(204).send();
    },
  );

  /**
   * POST /api/web3/membership-passes/:passId/verify
   * Check if the authenticated user's wallet holds a token from this pass contract.
   */
  app.post<{ Params: { passId: string } }>(
    "/membership-passes/:passId/verify",
    { onRequest: [app.authenticate] },
    async (req, reply) => {
      const userId = (req.user as { sub: string }).sub;
      const pass = await prisma.nftMembershipPass.findUnique({ where: { id: req.params.passId } });
      if (!pass || !pass.isActive) {
        return reply.status(404).send({ error: "NOT_FOUND", message: "Membership pass not found." });
      }

      const wallet = await prisma.walletConnection.findFirst({
        where: { userId, chainId: pass.chainId, isPrimary: true },
      });

      if (!wallet) {
        return reply.send({ data: { holdsPass: false, reason: "No connected wallet for this chain." } });
      }

      const ERC721_ABI = ["function balanceOf(address owner) view returns (uint256)"];
      try {
        const provider = getProvider(pass.chainId);
        const contract = new ethers.Contract(pass.contractAddress, ERC721_ABI, provider);
        const balance: bigint = await contract.balanceOf(wallet.address);
        const holdsPass = balance > 0n;
        return reply.send({
          data: {
            holdsPass,
            balance: balance.toString(),
            walletAddress: wallet.address,
            contractAddress: pass.contractAddress,
            chainId: pass.chainId,
          },
        });
      } catch (err) {
        app.log.error(err, "Membership pass verification failed");
        return reply.status(502).send({ error: "VERIFICATION_FAILED", message: "Could not verify token balance. Try again later." });
      }
    },
  );

  // ── On-chain attestations ─────────────────────────────────────────────────

  /**
   * POST /api/web3/attestations
   * Record an on-chain attestation for a creator.
   * The attestor signs a message to prove they made the attestation;
   * the txHash / onChainUid are optional references to EAS or similar.
   */
  app.post("/attestations", { onRequest: [app.authenticate] }, async (req, reply) => {
    const parsed = createAttestationSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const {
      creatorId,
      attestorAddress,
      attestationType,
      value,
      chainId,
      txHash,
      onChainUid,
      expiresAt,
      message,
      signature,
    } = parsed.data;

    // Verify signature from the attestor wallet
    let recoveredAddress: string;
    try {
      recoveredAddress = ethers.verifyMessage(message, signature);
    } catch {
      return reply.status(401).send({ error: "INVALID_SIGNATURE", message: "Could not recover address from signature." });
    }
    if (recoveredAddress.toLowerCase() !== attestorAddress.toLowerCase()) {
      return reply.status(401).send({ error: "INVALID_SIGNATURE", message: "Signature does not match attestorAddress." });
    }

    // Ensure creator exists
    const creator = await prisma.user.findUnique({ where: { id: creatorId }, select: { id: true, role: true } });
    if (!creator) {
      return reply.status(404).send({ error: "NOT_FOUND", message: "Creator not found." });
    }

    if (!CHAINS[chainId]) {
      return reply.status(400).send({ error: "UNSUPPORTED_CHAIN", message: `Chain ${chainId} is not supported.` });
    }

    const attestation = await prisma.creatorAttestation.create({
      data: {
        creatorId,
        attestorAddress: attestorAddress.toLowerCase(),
        attestationType,
        value,
        chainId,
        txHash,
        onChainUid,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
    });

    return reply.status(201).send({ data: attestation });
  });

  // ── CreatorStore factory deployment ──────────────────────────────────────

  /**
   * POST /api/web3/deploy-store
   * Deploy a per-creator CreatorStore clone via the factory contract on Base Sepolia.
   * The backend deployer wallet covers gas; the resulting store address is saved to
   * the creator's profile in the DB.
   *
   * Body: { chainId?: number }  (defaults to Base Sepolia 84532)
   */
  app.post("/deploy-store", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;

    const schema = z.object({
      chainId: z.number().int().positive().optional().default(84532),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const chainId = parsed.data.chainId;

    if (!CHAINS[chainId]) {
      return reply.status(400).send({ error: "UNSUPPORTED_CHAIN", message: `Chain ${chainId} is not supported.` });
    }

    // Resolve creator wallet address
    const wallet = await prisma.walletConnection.findFirst({
      where: { userId, chainId, isPrimary: true },
    });
    if (!wallet) {
      return reply.status(400).send({
        error: "NO_WALLET",
        message: `No primary wallet connected for chain ${chainId}. Connect a wallet first via /api/auth/wallet/connect.`,
      });
    }

    // Check if a store is already deployed for this creator
    const profile = await prisma.creatorProfile.findUnique({ where: { userId } });
    if (profile?.onChainStoreAddress) {
      return reply.status(409).send({
        error: "STORE_EXISTS",
        message: "A store is already deployed for this creator.",
        data: { storeAddress: profile.onChainStoreAddress, chainId: profile.storeChainId },
      });
    }

    const deployerKey = process.env.DEPLOYER_PRIVATE_KEY;
    const factoryAddress = process.env.CREATOR_STORE_FACTORY_ADDRESS;

    if (!deployerKey || !factoryAddress) {
      app.log.error("DEPLOYER_PRIVATE_KEY or CREATOR_STORE_FACTORY_ADDRESS not configured");
      return reply.status(503).send({
        error: "SERVICE_UNAVAILABLE",
        message: "Store deployment is not configured on this server.",
      });
    }

    try {
      const provider = getProvider(chainId);
      const deployer = new ethers.Wallet(deployerKey, provider);
      const factory = new ethers.Contract(factoryAddress, CreatorStoreFactoryArtifact.abi, deployer);

      app.log.info({ creator: wallet.address, chainId }, "Deploying CreatorStore clone via factory");

      const tx = await (factory["deployStore(address)"] as ethers.ContractFunction)(wallet.address);
      const receipt = await tx.wait(1);

      // Parse the StoreDeployed event
      const event = receipt.logs
        .map((log: { topics: string[]; data: string }) => {
          try {
            return factory.interface.parseLog(log);
          } catch {
            return null;
          }
        })
        .find((e: { name: string } | null) => e?.name === "StoreDeployed");

      const storeAddress: string = event?.args?.store ?? ethers.getAddress(receipt.logs[0]?.address ?? "0x0");

      // Persist store address on creator profile
      await prisma.creatorProfile.upsert({
        where: { userId },
        create: {
          userId,
          onChainStoreAddress: storeAddress.toLowerCase(),
          storeChainId: chainId,
          storeDeployedAt: new Date(),
        },
        update: {
          onChainStoreAddress: storeAddress.toLowerCase(),
          storeChainId: chainId,
          storeDeployedAt: new Date(),
        },
      });

      const explorer = CHAINS[chainId]?.blockExplorer;

      return reply.status(201).send({
        data: {
          storeAddress,
          chainId,
          txHash: receipt.hash,
          explorerUrl: explorer ? `${explorer}/address/${storeAddress}` : null,
        },
      });
    } catch (err) {
      app.log.error(err, "CreatorStore deployment failed");
      return reply.status(502).send({ error: "DEPLOY_FAILED", message: "Store deployment failed. Check server logs." });
    }
  });

  /**
   * GET /api/web3/store/me
   * Return the authenticated creator's deployed store address (if any).
   */
  app.get("/store/me", { onRequest: [app.authenticate] }, async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    const profile = await prisma.creatorProfile.findUnique({
      where: { userId },
      select: { onChainStoreAddress: true, storeChainId: true, storeDeployedAt: true },
    });
    if (!profile?.onChainStoreAddress) {
      return reply.send({ data: null });
    }
    const explorer = profile.storeChainId ? CHAINS[profile.storeChainId]?.blockExplorer : null;
    return reply.send({
      data: {
        storeAddress: profile.onChainStoreAddress,
        chainId: profile.storeChainId,
        storeDeployedAt: profile.storeDeployedAt,
        explorerUrl: explorer ? `${explorer}/address/${profile.onChainStoreAddress}` : null,
      },
    });
  });

  // ── IPFS upload ───────────────────────────────────────────────────────────

  /**
   * POST /api/web3/upload/ipfs
   * Pin arbitrary JSON metadata to IPFS via Pinata and return the CID.
   * Typically used to store product/NFT metadata before calling CreatorStore on-chain.
   *
   * Body: { metadata: Record<string, unknown>; name?: string }
   */
  app.post("/upload/ipfs", { onRequest: [app.authenticate] }, async (req, reply) => {
    const schema = z.object({
      metadata: z.record(z.unknown()),
      name: z.string().max(256).optional().default("ownedit-metadata"),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    const pinataJwt = process.env.PINATA_JWT;
    if (!pinataJwt) {
      return reply.status(503).send({
        error: "SERVICE_UNAVAILABLE",
        message: "IPFS pinning is not configured on this server (missing PINATA_JWT).",
      });
    }

    const { metadata, name } = parsed.data;

    try {
      const pinataRes = await fetch("https://api.pinata.cloud/pinning/pinJSONToIPFS", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${pinataJwt}`,
        },
        body: JSON.stringify({
          pinataContent: metadata,
          pinataMetadata: { name },
          pinataOptions: { cidVersion: 1 },
        }),
      });

      if (!pinataRes.ok) {
        const errBody = await pinataRes.text();
        app.log.error({ status: pinataRes.status, body: errBody }, "Pinata upload failed");
        return reply.status(502).send({ error: "IPFS_UPLOAD_FAILED", message: "Could not pin metadata to IPFS." });
      }

      const { IpfsHash: cid, PinSize: size } = (await pinataRes.json()) as {
        IpfsHash: string;
        PinSize: number;
        Timestamp: string;
      };

      return reply.status(201).send({
        data: {
          cid,
          uri: `ipfs://${cid}`,
          gatewayUrl: `https://gateway.pinata.cloud/ipfs/${cid}`,
          size,
        },
      });
    } catch (err) {
      app.log.error(err, "IPFS upload error");
      return reply.status(502).send({ error: "IPFS_UPLOAD_FAILED", message: "Unexpected error during IPFS upload." });
    }
  });

  /**
   * GET /api/web3/attestations
   * List attestations for a creator. Requires ?creatorId or ?username.
   * Optionally filter by ?type=verified_creator etc.
   */
  app.get("/attestations", async (req, reply) => {
    const schema = z.object({
      creatorId: z.string().optional(),
      username: z.string().optional(),
      type: z.string().optional(),
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: parsed.error.message });
    }

    let creatorId = parsed.data.creatorId;

    if (!creatorId && parsed.data.username) {
      const user = await prisma.user.findUnique({ where: { username: parsed.data.username }, select: { id: true } });
      if (!user) return reply.status(404).send({ error: "NOT_FOUND", message: "Creator not found." });
      creatorId = user.id;
    }

    if (!creatorId) {
      return reply.status(400).send({ error: "VALIDATION_ERROR", message: "Provide creatorId or username." });
    }

    const now = new Date();
    const attestations = await prisma.creatorAttestation.findMany({
      where: {
        creatorId,
        ...(parsed.data.type ? { attestationType: parsed.data.type } : {}),
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: { attestedAt: "desc" },
    });

    return reply.send({ data: attestations });
  });
};
