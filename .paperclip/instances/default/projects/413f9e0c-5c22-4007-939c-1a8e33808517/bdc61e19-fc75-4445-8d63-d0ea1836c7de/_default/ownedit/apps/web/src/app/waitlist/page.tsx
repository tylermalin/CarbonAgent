import type { Metadata } from "next";
import WaitlistForm from "./WaitlistForm";

export const metadata: Metadata = {
  title: "Reserve Founding Access — OwnedIt",
  description:
    "Join OwnedIt early access, get your referral link instantly, and unlock onboarding + continuity perks as trusted contacts join.",
};

interface Props {
  searchParams: { ref?: string };
}

export default function WaitlistPage({ searchParams }: Props) {
  return (
    <main className="min-h-screen bg-[#fbfaf8] px-4 py-14 text-[#1a1a1a] sm:py-20">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-8 text-center">
          <a href="/" className="inline-block text-2xl font-bold tracking-tight">
            OwnedIt
          </a>
          <p className="mt-3 text-sm text-[#666666]">Founding user pre-order and referral queue</p>
        </div>

        <section className="rounded-3xl border border-[#e8e3d8] bg-white p-7 shadow-sm sm:p-10">
          <div className="mb-7 text-center">
            <span className="inline-block rounded-full border border-[#e3dccd] bg-[#f4f1ea] px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#7b6f5a]">
              Reserve your spot
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Own it now. Keep it transferable later.</h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#5f5f5f] sm:text-base">
              Founding users get early onboarding, ownership mapping, beneficiary setup, and direct product feedback access.
            </p>
          </div>

          <WaitlistForm referredByCode={searchParams.ref} />

          <div className="mt-7 rounded-2xl border border-[#ebe7df] bg-[#faf9f6] p-5 text-sm text-[#4f4f4f]">
            <p className="font-semibold text-[#2f2f2f]">What you get now</p>
            <ul className="mt-2 space-y-1">
              <li>- Early onboarding and setup priority</li>
              <li>- Ownership mapping across key assets</li>
              <li>- Beneficiary assignment + continuity rule setup</li>
              <li>- Direct product feedback channel</li>
            </ul>
            <p className="mt-4 font-semibold text-[#2f2f2f]">What unlocks later</p>
            <ul className="mt-2 space-y-1">
              <li>- Advanced transfer automation</li>
              <li>- Expanded integrations</li>
              <li>- Higher-assurance continuity controls</li>
            </ul>
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-[#e8e3d8] bg-white p-5 text-sm text-[#4f4f4f] sm:p-6">
          <p className="font-semibold text-[#2f2f2f]">Referral incentives</p>
          <div className="mt-3 space-y-2">
            <Row left="1 referral" right="Fast-track activation" />
            <Row left="3 referrals" right="Priority onboarding window" />
            <Row left="5 referrals" right="Bonus module unlock" />
            <Row left="10 referrals" right="Private launch session invite" />
          </div>
          <p className="mt-4 text-xs text-[#6a6a6a]">14-day refund guarantee on paid founding plans.</p>
        </section>
      </div>
    </main>
  );
}

function Row({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-[#eee8dd] bg-[#fbfaf8] px-3 py-2">
      <span>{left}</span>
      <span className="font-medium text-[#6f6655]">{right}</span>
    </div>
  );
}
