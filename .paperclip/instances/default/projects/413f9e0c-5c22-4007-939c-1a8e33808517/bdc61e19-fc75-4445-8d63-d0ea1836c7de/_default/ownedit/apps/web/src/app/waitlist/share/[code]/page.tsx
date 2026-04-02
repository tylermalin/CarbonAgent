import type { Metadata } from "next";
import ShareDashboard from "./ShareDashboard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "You're on the list! — OwnedIt",
  description: "Share your referral link to skip the line and unlock Founding Creator perks.",
};

interface Props {
  params: { code: string };
}

interface ReferralInfo {
  referralCode: string;
  firstName: string | null;
  tier: "general" | "early_beta" | "founding_creator";
  position: number;
  referralCount: number;
  nextTierAt: number | null;
  spotsUntilNextTier: number;
}

async function getReferralInfo(code: string): Promise<ReferralInfo | null> {
  try {
    const entry = await prisma.waitlistEntry.findUnique({
      where: { referralCode: code },
      select: {
        referralCode: true,
        firstName: true,
        tier: true,
        position: true,
        _count: { select: { referrals: true } },
      },
    });
    if (!entry) return null;
    const referralCount = entry._count.referrals;
    const nextTierAt = referralCount < 3 ? 3 : referralCount < 7 ? 7 : null;
    return {
      referralCode: entry.referralCode,
      firstName: entry.firstName,
      tier: entry.tier as ReferralInfo["tier"],
      position: entry.position ?? 0,
      referralCount,
      nextTierAt,
      spotsUntilNextTier: nextTierAt ? nextTierAt - referralCount : 0,
    };
  } catch {
    return null;
  }
}

const TIER_LABELS: Record<string, { label: string; color: string; icon: string }> = {
  general: { label: "Early Access", color: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300", icon: "🎫" },
  early_beta: { label: "Beta Creator", color: "bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-300", icon: "⚡" },
  founding_creator: { label: "Founding Creator", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300", icon: "👑" },
};

export default async function SharePage({ params }: Props) {
  const code = params.code.toUpperCase();
  const info = await getReferralInfo(code);

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "https://ownedit.com";
  const referralUrl = `${baseUrl}/waitlist?ref=${code}`;

  const tier = info ? TIER_LABELS[info.tier] : TIER_LABELS.general;
  const firstName = info?.firstName ?? null;
  const position = info?.position ?? null;
  const referralCount = info?.referralCount ?? 0;
  const nextTierAt = info?.nextTierAt ?? 3;
  const spotsLeft = info?.spotsUntilNextTier ?? 3;

  const progressPct =
    info?.tier === "founding_creator"
      ? 100
      : info?.tier === "early_beta"
      ? Math.min(100, Math.round(((referralCount - 3) / 4) * 100))
      : Math.min(100, Math.round((referralCount / 3) * 100));

  return (
    <main className="min-h-screen bg-white dark:bg-gray-950 flex flex-col items-center justify-center px-4 py-16">
      {/* Background glow */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[700px] rounded-full bg-brand-500/10 blur-3xl" />
      </div>

      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <a href="/" className="inline-block font-extrabold text-2xl text-brand-600 dark:text-brand-400">
            OwnedIt
          </a>
        </div>

        {/* Success card */}
        <div className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-xl shadow-gray-200/50 dark:shadow-none p-8 sm:p-10 mb-5">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="text-5xl mb-4">🎉</div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
              {firstName ? `You're in, ${firstName}!` : "You're on the list!"}
            </h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              {position ? `You're #${position.toLocaleString()} on the waitlist.` : "Your spot is reserved."}{" "}
              Share your link to move up.
            </p>
          </div>

          {/* Tier badge */}
          <div className="flex justify-center mb-6">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-bold border ${tier.color}`}>
              <span>{tier.icon}</span> {tier.label}
            </span>
          </div>

          {/* Progress bar */}
          {info?.tier !== "founding_creator" && (
            <div className="mb-8">
              <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-2">
                <span>{referralCount} referral{referralCount !== 1 ? "s" : ""}</span>
                <span>
                  {spotsLeft} more to{" "}
                  <span className={info?.tier === "early_beta" ? "text-yellow-600 dark:text-yellow-400 font-semibold" : "text-brand-500 font-semibold"}>
                    {info?.tier === "early_beta" ? "Founding Creator" : "Beta Creator"}
                  </span>
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-fuchsia-400 transition-all duration-500"
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>Now</span>
                <span>{nextTierAt} refs</span>
              </div>
            </div>
          )}

          {info?.tier === "founding_creator" && (
            <div className="mb-8 rounded-2xl bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 p-4 text-center">
              <p className="text-yellow-800 dark:text-yellow-300 font-semibold">
                👑 You&apos;re a Founding Creator! Maximum perks unlocked.
              </p>
            </div>
          )}

          {/* Share section */}
          <ShareDashboard referralUrl={referralUrl} referralCode={code} />
        </div>

        {/* Next tier motivation */}
        {info?.tier !== "founding_creator" && (
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 p-5">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
              Unlock next tier in {spotsLeft} referral{spotsLeft !== 1 ? "s" : ""}
            </p>
            <div className="space-y-2">
              {info?.tier === "general" && (
                <>
                  <Perk icon="⚡" text="Skip the line" />
                  <Perk icon="🧪" text="Beta program access" />
                  <Perk icon="🏅" text="Early Creator badge" />
                </>
              )}
              {info?.tier === "early_beta" && (
                <>
                  <Perk icon="👑" text="Lifetime Founding Creator badge" />
                  <Perk icon="🎁" text="6 months free Pro tier" />
                  <Perk icon="🗺️" text="Direct roadmap input" />
                  <Perk icon="🏆" text="Founding hall of fame" />
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function Perk({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
      <span>{icon}</span> {text}
    </div>
  );
}
