import type { Metadata } from "next";
import ShareDashboard from "./ShareDashboard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "You're on the list! — OwnedIt",
  description: "Share your referral link to move up the queue and unlock Founding benefits.",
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
}

const MILESTONES = [
  { count: 1, label: "Fast-track activation" },
  { count: 3, label: "Priority onboarding window" },
  { count: 5, label: "Bonus module unlock" },
  { count: 10, label: "Private launch session invite" },
] as const;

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

    return {
      referralCode: entry.referralCode,
      firstName: entry.firstName,
      tier: entry.tier as ReferralInfo["tier"],
      position: entry.position ?? 0,
      referralCount: entry._count.referrals,
    };
  } catch {
    return null;
  }
}

const TIER_LABELS: Record<ReferralInfo["tier"], { label: string; color: string; icon: string }> = {
  general: {
    label: "Early Access",
    color: "bg-gray-100 text-gray-700",
    icon: "Ticket",
  },
  early_beta: {
    label: "Beta Creator",
    color: "bg-[#efe9dc] text-[#66573c]",
    icon: "Bolt",
  },
  founding_creator: {
    label: "Founding Creator",
    color: "bg-[#111111] text-white",
    icon: "Crown",
  },
};

export default async function SharePage({ params }: Props) {
  const code = params.code.toUpperCase();
  const info = await getReferralInfo(code);

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "https://ownedit.xyz";
  const referralUrl = `${baseUrl}/waitlist?ref=${code}`;

  const tier = info ? TIER_LABELS[info.tier] : TIER_LABELS.general;
  const firstName = info?.firstName ?? null;
  const position = info?.position ?? null;
  const referralCount = info?.referralCount ?? 0;
  const nextMilestone = MILESTONES.find((milestone) => milestone.count > referralCount) ?? null;
  const completionPct = Math.min(100, Math.round((referralCount / 10) * 100));

  return (
    <main className="min-h-screen bg-[#fbfaf8] px-4 py-14 text-[#1a1a1a] sm:py-20">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-7 text-center">
          <a href="/" className="inline-block text-2xl font-bold tracking-tight">
            OwnedIt
          </a>
        </div>

        <section className="rounded-3xl border border-[#e8e3d8] bg-white p-7 shadow-sm sm:p-10">
          <div className="text-center">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {firstName ? `You're in, ${firstName}.` : "You're in."}
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-sm text-[#5f5f5f] sm:text-base">
              {position ? `You're #${position.toLocaleString()} on the waitlist.` : "Your spot is reserved."} Invite trusted contacts to move up the queue.
            </p>
          </div>

          <div className="mt-5 flex justify-center">
            <span className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold ${tier.color}`}>
              <span>{tier.icon}</span>
              {tier.label}
            </span>
          </div>

          <div className="mt-7 rounded-2xl border border-[#ede7da] bg-[#faf9f6] p-5">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span>{referralCount} trusted contact{referralCount === 1 ? "" : "s"} joined</span>
              <span className="font-medium text-[#6f6655]">{completionPct}% to top status</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ece6d8]">
              <div className="h-full rounded-full bg-[#7b6f5a]" style={{ width: `${Math.max(4, completionPct)}%` }} />
            </div>
            <p className="mt-2 text-xs text-[#666666]">
              {nextMilestone
                ? `${nextMilestone.count - referralCount} more to unlock: ${nextMilestone.label}`
                : "All referral milestones unlocked."}
            </p>
          </div>

          <div className="mt-4 rounded-2xl border border-[#efe7d5] bg-[#f7f3e9] p-4 text-sm text-[#5f4d2b]">
            {referralCount} people trust you with access planning.
          </div>

          <div className="mt-8">
            <ShareDashboard referralUrl={referralUrl} referralCode={code} />
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-[#e8e3d8] bg-white p-5 sm:p-6">
          <p className="text-sm font-semibold text-[#2f2f2f]">Milestone rewards</p>
          <ul className="mt-3 space-y-2 text-sm text-[#4f4f4f]">
            {MILESTONES.map((milestone) => {
              const unlocked = referralCount >= milestone.count;
              return (
                <li key={milestone.count} className="flex items-center justify-between rounded-lg border border-[#eee8dd] bg-[#fbfaf8] px-3 py-2">
                  <span>{milestone.count} referral{milestone.count === 1 ? "" : "s"}</span>
                  <span className={unlocked ? "font-semibold text-[#3c5c2d]" : "text-[#6f6655]"}>
                    {unlocked ? `Unlocked: ${milestone.label}` : milestone.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </main>
  );
}
