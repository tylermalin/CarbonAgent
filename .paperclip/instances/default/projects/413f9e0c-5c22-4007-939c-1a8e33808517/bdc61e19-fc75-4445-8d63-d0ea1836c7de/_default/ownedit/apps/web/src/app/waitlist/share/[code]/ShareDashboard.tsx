"use client";

import { useState } from "react";

interface Props {
  referralUrl: string;
  referralCode: string;
}

const TWEET_TEXT = (url: string) =>
  encodeURIComponent(
    `I just joined the @OwnedIt waitlist — a platform that lets creators own their audience on-chain and keep 100% of what they earn.\n\nJoin me and we both move up the list: ${url}`
  );

export default function ShareDashboard({ referralUrl, referralCode }: Props) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback: select input
      const input = document.getElementById("referral-link") as HTMLInputElement | null;
      input?.select();
    }
  }

  const tweetUrl = `https://twitter.com/intent/tweet?text=${TWEET_TEXT(referralUrl)}`;

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 text-center">
        Your unique referral link
      </p>

      {/* Referral link input + copy */}
      <div className="flex items-center gap-2">
        <input
          id="referral-link"
          readOnly
          value={referralUrl}
          className="flex-1 min-w-0 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-4 py-3 text-sm text-gray-600 dark:text-gray-300 font-mono focus:outline-none select-all"
          onFocus={(e) => e.target.select()}
        />
        <button
          onClick={copyLink}
          className={`shrink-0 rounded-xl px-4 py-3 text-sm font-bold transition-all ${
            copied
              ? "bg-green-500 text-white"
              : "bg-brand-500 text-white hover:bg-brand-600"
          }`}
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>

      {/* Referral code badge */}
      <p className="text-center text-xs text-gray-400">
        Your code: <span className="font-mono font-bold text-gray-600 dark:text-gray-300">{referralCode}</span>
      </p>

      {/* Share buttons */}
      <div className="flex gap-3 pt-2">
        <a
          href={tweetUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          <span>𝕏</span> Tweet
        </a>
        <button
          onClick={async () => {
            if (navigator.share) {
              await navigator.share({
                title: "Join me on OwnedIt",
                text: "Own your audience, get paid to create — join the OwnedIt waitlist",
                url: referralUrl,
              });
            } else {
              copyLink();
            }
          }}
          className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          <span>↗</span> Share
        </button>
      </div>
    </div>
  );
}
