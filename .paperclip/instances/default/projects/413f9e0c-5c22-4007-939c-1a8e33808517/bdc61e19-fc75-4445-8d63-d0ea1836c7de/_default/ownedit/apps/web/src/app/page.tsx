import Link from "next/link";

const BENEFITS = [
  {
    icon: "✍️",
    title: "AI-powered drafts in your voice",
    desc: "Generate posts, newsletters, and scripts with one click — trained on your style, not a generic prompt.",
  },
  {
    icon: "💸",
    title: "Keep 100% of what you earn",
    desc: "Subscriptions, tips, and token-gated content with zero platform cuts. Your money, your terms.",
  },
  {
    icon: "⛓️",
    title: "Your audience lives on-chain",
    desc: "NFT memberships and wallet-linked fans — your audience moves with you, not with a platform.",
  },
  {
    icon: "📡",
    title: "Publish everywhere at once",
    desc: "Write once, schedule and distribute to Twitter, LinkedIn, email, and Instagram simultaneously.",
  },
  {
    icon: "🔐",
    title: "Token-gate any content",
    desc: "Make exclusive posts, courses, and drops accessible only to holders of your NFT membership pass.",
  },
  {
    icon: "🌐",
    title: "Your own Web3 identity",
    desc: "Link your ENS name, verify credentials on-chain, and build a provable reputation that follows you forever.",
  },
];

const SOCIAL_PROOF = [
  { handle: "@maya_creates", quote: "Finally — a platform built for creators, not advertisers." },
  { handle: "@devmarketing", quote: "The AI drafts sound exactly like me. Insane." },
  { handle: "@solkid.eth", quote: "On-chain audience ownership is the future. OwnedIt gets it." },
];

const TIERS = [
  {
    name: "Early Access",
    refs: 0,
    color: "from-gray-100 to-gray-50 border-gray-200 dark:from-gray-800 dark:to-gray-900 dark:border-gray-700",
    badge: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
    perks: ["Join the waitlist", "Access on launch day"],
    highlight: false,
  },
  {
    name: "Beta Creator",
    refs: 3,
    color: "from-brand-50 to-fuchsia-50 border-brand-200 dark:from-brand-950 dark:to-fuchsia-950 dark:border-brand-800",
    badge: "bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-300",
    perks: ["Skip the line", "Beta program access", "Early creator badge"],
    highlight: false,
  },
  {
    name: "Founding Creator",
    refs: 7,
    color: "from-yellow-50 to-amber-50 border-yellow-300 dark:from-yellow-950 dark:to-amber-950 dark:border-yellow-700",
    badge: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
    perks: [
      "Lifetime founding badge",
      "6 months free Pro tier",
      "Direct roadmap input",
      "Founding hall of fame",
    ],
    highlight: true,
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white dark:bg-gray-950 overflow-x-hidden">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 backdrop-blur-md bg-white/80 dark:bg-gray-950/80 border-b border-gray-100 dark:border-gray-900">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <span className="font-bold text-xl text-brand-600 dark:text-brand-400 tracking-tight">OwnedIt</span>
          <Link
            href="/waitlist"
            className="rounded-full bg-brand-500 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-600 transition-colors"
          >
            Join the waitlist
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="inline-block rounded-full bg-brand-100 dark:bg-brand-900/30 px-4 py-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300 mb-6 border border-brand-200 dark:border-brand-800">
            🚀 Pre-launch — Founding Creator spots are filling fast
          </span>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-gray-900 dark:text-white leading-[1.05]">
            Own your audience.
            <br />
            <span className="bg-gradient-to-r from-brand-500 to-fuchsia-400 bg-clip-text text-transparent">
              Get paid to create.
            </span>
          </h1>

          <p className="mt-7 text-xl leading-8 text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            OwnedIt gives creators AI tools to write, monetize, and publish everywhere —
            while your audience lives on a wallet you own, not a platform&apos;s database.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/waitlist"
              className="rounded-full bg-brand-500 px-10 py-4 text-lg font-bold text-white shadow-lg shadow-brand-500/30 hover:bg-brand-600 hover:shadow-brand-600/30 transition-all"
            >
              Claim your spot →
            </Link>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Free forever · No credit card · Refer friends to skip the line
            </p>
          </div>

          {/* Social proof numbers */}
          <div className="mt-14 flex flex-wrap items-center justify-center gap-10 text-center">
            {[
              { value: "2,400+", label: "creators on waitlist" },
              { value: "0%", label: "platform cut" },
              { value: "Web3", label: "native ownership" },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="text-3xl font-extrabold text-gray-900 dark:text-white">{stat.value}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits grid */}
      <section className="py-20 px-4 bg-gray-50 dark:bg-gray-900/50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-bold text-center text-gray-900 dark:text-white mb-4">
            Everything you need to go independent
          </h2>
          <p className="text-center text-gray-500 dark:text-gray-400 mb-14 max-w-xl mx-auto">
            We built the tools you wish existed — and kept the platform cuts at zero.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {BENEFITS.map((b) => (
              <div
                key={b.title}
                className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-7 hover:border-brand-300 dark:hover:border-brand-700 transition-colors"
              >
                <div className="text-4xl mb-4">{b.icon}</div>
                <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-2">{b.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Referral tiers / viral offer */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="inline-block rounded-full bg-yellow-100 dark:bg-yellow-900/30 px-4 py-1.5 text-sm font-semibold text-yellow-800 dark:text-yellow-300 mb-6 border border-yellow-200 dark:border-yellow-800">
            🎁 Refer friends to unlock exclusive perks
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            The more you share, the more you get
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mb-14 max-w-xl mx-auto">
            Every person you refer moves you up the list and unlocks better launch perks.
            Founding Creator spots are strictly limited.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`relative rounded-2xl border bg-gradient-to-b ${tier.color} p-7 text-left ${
                  tier.highlight ? "ring-2 ring-yellow-400 dark:ring-yellow-600" : ""
                }`}
              >
                {tier.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-yellow-400 px-3 py-0.5 text-xs font-bold text-yellow-900 whitespace-nowrap">
                    Most exclusive
                  </div>
                )}
                <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold mb-4 ${tier.badge}`}>
                  {tier.name}
                </span>
                <div className="text-2xl font-extrabold text-gray-900 dark:text-gray-100 mb-1">
                  {tier.refs === 0 ? "Join free" : `${tier.refs}+ referrals`}
                </div>
                <ul className="mt-4 space-y-2">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <span className="text-brand-500">✓</span> {perk}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-10">
            <Link
              href="/waitlist"
              className="rounded-full bg-brand-500 px-10 py-4 text-lg font-bold text-white shadow-lg shadow-brand-500/30 hover:bg-brand-600 transition-all inline-block"
            >
              Get my referral link →
            </Link>
          </div>
        </div>
      </section>

      {/* Social proof quotes */}
      <section className="py-16 px-4 bg-gray-50 dark:bg-gray-900/50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-10">
            Creators are already excited
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {SOCIAL_PROOF.map((s) => (
              <div
                key={s.handle}
                className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6"
              >
                <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed mb-4">
                  &ldquo;{s.quote}&rdquo;
                </p>
                <p className="text-xs font-semibold text-brand-500">{s.handle}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-4xl font-extrabold text-gray-900 dark:text-white mb-5">
            Ready to own it?
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mb-10 text-lg">
            Join thousands of creators building their independent business on OwnedIt.
            It&apos;s free — and referring just 7 friends makes you a Founding Creator.
          </p>
          <Link
            href="/waitlist"
            className="rounded-full bg-brand-500 px-12 py-5 text-xl font-bold text-white shadow-xl shadow-brand-500/30 hover:bg-brand-600 transition-all inline-block"
          >
            Join the waitlist — it&apos;s free
          </Link>
          <p className="mt-4 text-sm text-gray-400">No credit card. No spam. Just early access.</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 dark:border-gray-900 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-400">
          <span className="font-bold text-brand-500">OwnedIt</span>
          <span>© {new Date().getFullYear()} OwnedIt. Own your audience.</span>
        </div>
      </footer>
    </main>
  );
}
