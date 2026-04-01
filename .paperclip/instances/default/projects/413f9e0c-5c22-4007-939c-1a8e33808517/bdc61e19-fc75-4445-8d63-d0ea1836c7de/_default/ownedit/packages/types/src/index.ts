// ─── User & Creator ──────────────────────────────────────────────────────────

export type UserRole = "creator" | "fan" | "admin";

export interface User {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  role: UserRole;
  walletAddress?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatorProfile {
  userId: string;
  bio?: string;
  websiteUrl?: string;
  socialLinks: SocialLinks;
  subscriberCount: number;
  isVerified: boolean;
  onChainProfileAddress?: string;
}

export interface SocialLinks {
  twitter?: string;
  instagram?: string;
  youtube?: string;
  tiktok?: string;
  farcaster?: string;
  lens?: string;
}

// ─── Content ─────────────────────────────────────────────────────────────────

export type ContentType = "post" | "video" | "audio" | "newsletter" | "nft";
export type ContentVisibility = "public" | "subscriber" | "token_gated";

export interface Content {
  id: string;
  creatorId: string;
  type: ContentType;
  title: string;
  body?: string;
  mediaUrl?: string;
  visibility: ContentVisibility;
  tokenGateAddress?: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Monetization ────────────────────────────────────────────────────────────

export type SubscriptionTier = "free" | "basic" | "pro" | "founder";

export interface Subscription {
  id: string;
  subscriberId: string;
  creatorId: string;
  tier: SubscriptionTier;
  priceUsd: number;
  activeUntil: string;
  createdAt: string;
}

export interface Tip {
  id: string;
  senderId: string;
  creatorId: string;
  contentId?: string;
  amountUsd: number;
  message?: string;
  txHash?: string;
  createdAt: string;
}

// ─── API Responses ───────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  meta?: PaginationMeta;
}

export interface ApiError {
  error: string;
  message: string;
  statusCode: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  username: string;
  displayName: string;
  password: string;
  role?: UserRole;
}
