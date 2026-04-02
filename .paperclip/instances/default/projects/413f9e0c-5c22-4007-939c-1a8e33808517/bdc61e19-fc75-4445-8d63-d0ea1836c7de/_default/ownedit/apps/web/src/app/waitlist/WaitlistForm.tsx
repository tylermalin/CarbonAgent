"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  referredByCode?: string;
}

const GOALS = [
  "Protect long-term access",
  "Plan inheritance transfer",
  "Set up trusted contacts",
  "General early access",
] as const;

const WALLET_OPTIONS = ["MetaMask", "Coinbase Wallet", "Phantom", "Other / none"] as const;

export default function WaitlistForm({ referredByCode }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [walletType, setWalletType] = useState("");
  const [primaryGoal, setPrimaryGoal] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/waitlist/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          firstName: firstName.trim() || undefined,
          referralCode: referredByCode,
          walletType: walletType || undefined,
          primaryGoal: primaryGoal || undefined,
        }),
      });

      if (!res.ok && res.status !== 200) {
        const data = await res.json();
        setError(data?.message ?? "Something went wrong. Please try again.");
        return;
      }

      const data = await res.json();
      router.push(`/waitlist/share/${data.referralCode}`);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="firstName" className="mb-1.5 block text-sm font-medium text-[#4b4b4b]">
          First name <span className="font-normal text-[#9a9a9a]">(optional)</span>
        </label>
        <input
          id="firstName"
          type="text"
          autoComplete="given-name"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          placeholder="Your first name"
          className="w-full rounded-xl border border-[#ddd6c8] bg-white px-4 py-3 text-[#1f1f1f] placeholder-[#9b9b9b] transition focus:border-[#9f8a62] focus:outline-none focus:ring-2 focus:ring-[#d4c5a7]"
        />
      </div>

      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[#4b4b4b]">
          Email address <span className="text-red-500">*</span>
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-xl border border-[#ddd6c8] bg-white px-4 py-3 text-[#1f1f1f] placeholder-[#9b9b9b] transition focus:border-[#9f8a62] focus:outline-none focus:ring-2 focus:ring-[#d4c5a7]"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="walletType" className="mb-1.5 block text-sm font-medium text-[#4b4b4b]">
            Wallet type <span className="font-normal text-[#9a9a9a]">(optional)</span>
          </label>
          <select
            id="walletType"
            value={walletType}
            onChange={(e) => setWalletType(e.target.value)}
            className="w-full rounded-xl border border-[#ddd6c8] bg-white px-4 py-3 text-[#1f1f1f] transition focus:border-[#9f8a62] focus:outline-none focus:ring-2 focus:ring-[#d4c5a7]"
          >
            <option value="">Select</option>
            {WALLET_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="primaryGoal" className="mb-1.5 block text-sm font-medium text-[#4b4b4b]">
            Primary goal <span className="font-normal text-[#9a9a9a]">(optional)</span>
          </label>
          <select
            id="primaryGoal"
            value={primaryGoal}
            onChange={(e) => setPrimaryGoal(e.target.value)}
            className="w-full rounded-xl border border-[#ddd6c8] bg-white px-4 py-3 text-[#1f1f1f] transition focus:border-[#9f8a62] focus:outline-none focus:ring-2 focus:ring-[#d4c5a7]"
          >
            <option value="">Select</option>
            {GOALS.map((goal) => (
              <option key={goal} value={goal}>
                {goal}
              </option>
            ))}
          </select>
        </div>
      </div>

      {referredByCode && (
        <div className="rounded-xl border border-[#ddd3bf] bg-[#f7f2e8] px-4 py-3 text-sm text-[#5f4d2b]">
          You were invited by a trusted contact. Your first successful referral unlock is one invite away.
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={loading || !email}
        className="w-full rounded-xl bg-[#111111] px-6 py-3.5 text-base font-semibold text-white transition hover:bg-[#222222] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Reserving spot..." : "Reserve my spot"}
      </button>

      <p className="text-center text-xs text-[#868686]">No spam. Unsubscribe anytime.</p>
    </form>
  );
}
