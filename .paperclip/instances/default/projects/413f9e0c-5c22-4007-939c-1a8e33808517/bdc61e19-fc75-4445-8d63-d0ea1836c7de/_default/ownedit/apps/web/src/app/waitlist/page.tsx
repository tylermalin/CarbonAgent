import type { Metadata } from "next";
import WaitlistForm from "./WaitlistForm";

export const metadata: Metadata = {
  title: "Join the Waitlist — OwnedIt",
  description:
    "Claim your spot on the OwnedIt waitlist. Refer friends to skip the line and unlock Founding Creator perks.",
};

interface Props {
  searchParams: { ref?: string };
}

export default function WaitlistPage({ searchParams }: Props) {
  return (
    <main className="min-h-screen bg-white dark:bg-gray-950 flex flex-col items-center justify-center px-4 py-16">
      {/* Background glow */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[700px] rounded-full bg-brand-500/10 blur-3xl" />
      </div>

      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <a href="/" className="inline-block font-extrabold text-2xl text-brand-600 dark:text-brand-400">
            OwnedIt
          </a>
        </div>

        <div className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-xl shadow-gray-200/50 dark:shadow-none p-8 sm:p-10">
          <div className="text-center mb-8">
            <span className="inline-block rounded-full bg-brand-100 dark:bg-brand-900/30 px-3 py-1 text-xs font-bold text-brand-700 dark:text-brand-300 mb-4 border border-brand-200 dark:border-brand-800">
              Pre-launch waitlist
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
              Claim your spot
            </h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Join free. Refer 3 friends to skip the line. Refer 7 to become a Founding Creator.
            </p>
          </div>

          <WaitlistForm referredByCode={searchParams.ref} />
        </div>

        {/* Tier preview */}
        <div className="mt-6 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 p-5">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
            Unlock perks by referring friends
          </p>
          <div className="space-y-2.5">
            {[
              { refs: "3 referrals", perk: "Skip the line + Beta access", color: "text-brand-500" },
              { refs: "7 referrals", perk: "Founding Creator — 6 mo free Pro", color: "text-yellow-600 dark:text-yellow-400" },
            ].map((row) => (
              <div key={row.refs} className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">{row.refs}</span>
                <span className={`text-sm font-semibold ${row.color}`}>{row.perk}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
