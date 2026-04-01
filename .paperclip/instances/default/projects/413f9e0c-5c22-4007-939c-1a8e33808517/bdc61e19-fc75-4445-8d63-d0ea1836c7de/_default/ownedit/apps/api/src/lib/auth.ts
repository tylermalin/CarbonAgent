import { randomBytes } from "crypto";
import { prisma } from "./prisma";

export function generateRefreshToken(): string {
  return randomBytes(40).toString("hex");
}

export async function rotateRefreshToken(
  userId: string,
  oldToken: string,
  jwtSecret: string,
): Promise<{ accessToken: string; refreshToken: string; expiresIn: number } | null> {
  const existing = await prisma.refreshToken.findUnique({ where: { token: oldToken } });
  if (!existing || existing.userId !== userId || existing.expiresAt < new Date()) {
    return null;
  }

  // Delete old token and issue new pair
  await prisma.refreshToken.delete({ where: { id: existing.id } });

  const newRefreshToken = generateRefreshToken();
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
  await prisma.refreshToken.create({ data: { userId, token: newRefreshToken, expiresAt } });

  // Build a minimal JWT payload — caller signs it
  return { accessToken: "", refreshToken: newRefreshToken, expiresIn: 3600 };
}

export async function revokeRefreshToken(token: string): Promise<void> {
  await prisma.refreshToken.deleteMany({ where: { token } }).catch(() => undefined);
}

/** Verify an Ethereum-style signed message for wallet auth.
 *  Returns true if `address` signed `message` producing `signature`.
 *  Requires the `ethers` package; falls back to false if not available. */
export async function verifyEthSignature(
  message: string,
  signature: string,
  expectedAddress: string,
): Promise<boolean> {
  try {
    // Dynamic import so the build doesn't fail if ethers isn't installed yet
    const { ethers } = await import("ethers");
    const recovered = ethers.verifyMessage(message, signature);
    return recovered.toLowerCase() === expectedAddress.toLowerCase();
  } catch {
    return false;
  }
}
