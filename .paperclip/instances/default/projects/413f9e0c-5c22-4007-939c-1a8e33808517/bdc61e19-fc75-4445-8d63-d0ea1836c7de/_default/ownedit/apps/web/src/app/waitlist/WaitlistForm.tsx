"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  referredByCode?: string;
}

export default function WaitlistForm({ referredByCode }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api/waitlist/join`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            firstName: firstName.trim() || undefined,
            referralCode: referredByCode,
          }),
        }
      );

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
        <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          First name <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <input
          id="firstName"
          type="text"
          autoComplete="given-name"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          placeholder="Your first name"
          className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition"
        />
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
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
          className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition"
        />
      </div>

      {referredByCode && (
        <div className="flex items-center gap-2 rounded-xl bg-brand-50 dark:bg-brand-900/20 border border-brand-200 dark:border-brand-800 px-4 py-3">
          <span className="text-brand-500 text-lg">🎉</span>
          <p className="text-sm text-brand-700 dark:text-brand-300 font-medium">
            You were invited! You&apos;ll both move up the list.
          </p>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 px-4 py-3">
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={loading || !email}
        className="w-full rounded-xl bg-brand-500 px-6 py-3.5 text-base font-bold text-white shadow-md shadow-brand-500/30 hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      >
        {loading ? "Joining…" : "Claim my spot →"}
      </button>

      <p className="text-center text-xs text-gray-400">
        No spam, ever. Unsubscribe anytime.
      </p>
    </form>
  );
}
