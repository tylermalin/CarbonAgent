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

export type SubscriptionStatus = "active" | "past_due" | "canceled" | "trialing" | "incomplete";
export type BillingInterval = "monthly" | "yearly";
export type TipStatus = "pending" | "succeeded" | "failed";
export type TokenType = "ERC20" | "ERC721" | "ERC1155";
export type StripeConnectStatus = "pending" | "active" | "restricted" | "disabled";

export interface SubscriptionTier {
  id: string;
  creatorId: string;
  name: string;
  description?: string;
  priceMonthly: number; // cents
  priceYearly?: number; // cents
  perks: string[];
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Subscription {
  id: string;
  subscriberId: string;
  tierId: string;
  creatorId: string;
  status: SubscriptionStatus;
  interval: BillingInterval;
  stripeSubscriptionId?: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Tip {
  id: string;
  senderId: string;
  creatorId: string;
  amount: number; // cents
  message?: string;
  stripePaymentIntentId?: string;
  status: TipStatus;
  createdAt: string;
}

export interface TokenGate {
  id: string;
  creatorId: string;
  tierId?: string;
  name: string;
  contractAddress: string;
  chainId: number;
  tokenType: TokenType;
  minBalance: string;
  createdAt: string;
  updatedAt: string;
}

export interface StripeConnect {
  connected: boolean;
  stripeAccountId?: string;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
  status: StripeConnectStatus;
}

export interface RevenueDashboard {
  mrr: number; // cents, monthly recurring revenue from active subscriptions
  totalTipsSince: number; // cents
  tipCount: number;
  subscriberCount: number;
  tierBreakdown: Array<{
    tierId: string;
    tierName: string;
    subscriberCount: number;
    mrr: number;
  }>;
  sinceDate: string;
}

// ─── Tip request / response ───────────────────────────────────────────────────

export interface CreateTipRequest {
  creatorId: string;
  amount: number; // cents, minimum 100
  message?: string;
}

export interface CreateTipResponse {
  tipId: string;
  clientSecret: string; // Stripe PaymentIntent client secret for frontend confirmation
}

// ─── Subscribe request / response ────────────────────────────────────────────

export interface SubscribeRequest {
  tierId: string;
  interval?: BillingInterval;
}

export interface SubscribeResponse {
  checkoutUrl?: string; // set for paid tiers
  sessionId?: string;
  subscription?: Subscription; // set for free tiers
}

// ─── Token gate verification ─────────────────────────────────────────────────

export interface TokenGateVerifyResult {
  passes: boolean;
  balance?: string;
  required?: string;
  walletAddress?: string;
  reason?: string;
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

// ─── AI Content Creation ──────────────────────────────────────────────────────

export type ContentChannel = "blog" | "twitter" | "linkedin" | "email" | "instagram" | "script";
export type ContentTone = "professional" | "casual" | "witty" | "inspirational" | "educational";
export type DraftStatus = "draft" | "published" | "archived";
export type ScheduleStatus = "pending" | "published" | "failed" | "cancelled";

export interface ContentDraft {
  id: string;
  creatorId: string;
  title?: string;
  body: string;
  channel: ContentChannel;
  tone?: string;
  status: DraftStatus;
  sourceId?: string;
  sourceBody?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduledPost {
  id: string;
  creatorId: string;
  draftId?: string;
  title?: string;
  body: string;
  channel: ContentChannel;
  status: ScheduleStatus;
  scheduledAt: string;
  publishedAt?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GenerateDraftRequest {
  topic: string;
  channel?: ContentChannel;
  tone?: ContentTone;
  context?: string;
}

export interface RepurposeRequest {
  draftId?: string;
  sourceBody?: string;
  targetChannels: ContentChannel[];
  tone?: ContentTone;
}

export interface SchedulePostRequest {
  draftId?: string;
  title?: string;
  body?: string;
  channel?: ContentChannel;
  scheduledAt: string; // ISO datetime
}
