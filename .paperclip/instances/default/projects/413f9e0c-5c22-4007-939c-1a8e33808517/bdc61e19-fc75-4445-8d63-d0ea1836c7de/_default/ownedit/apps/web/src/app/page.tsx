import Link from "next/link";

const BENEFITS = [
  {
    label: "01",
    title: "AI writing in your voice",
    desc: "Generate posts, newsletters, and scripts trained on your style — not a generic prompt engine.",
    accent: "text-brand-500",
  },
  {
    label: "02",
    title: "Keep 100% of what you earn",
    desc: "Subscriptions, tips, and token-gated content with zero platform cuts. Your money, your terms.",
    accent: "text-sage-500",
  },
  {
    label: "03",
    title: "Your audience lives on-chain",
    desc: "NFT memberships and wallet-linked fans — your audience moves with you, not with a platform.",
    accent: "text-floral-500",
  },
  {
    label: "04",
    title: "Publish everywhere at once",
    desc: "Write once, distribute to Twitter, LinkedIn, email, and Instagram simultaneously.",
    accent: "text-brand-500",
  },
  {
    label: "05",
    title: "Token-gate any content",
    desc: "Make exclusive posts, courses, and drops accessible only to holders of your NFT membership pass.",
    accent: "text-sage-500",
  },
  {
    label: "06",
    title: "Your own Web3 identity",
    desc: "Link your ENS name, verify credentials on-chain, and build a provable reputation that follows you.",
    accent: "text-floral-500",
  },
];

const SOCIAL_PROOF = [
  {
    handle: "@maya_creates",
    quote: "Finally — a platform built for creators, not advertisers.",
    role: "Visual Artist",
  },
  {
    handle: "@devmarketing",
    quote: "The AI drafts sound exactly like me. Insane how good it is.",
    role: "Developer & Educator",
  },
  {
    handle: "@solkid.eth",
    quote: "On-chain audience ownership is the future. OwnedIt gets it.",
    role: "Web3 Creator",
  },
];

const TIERS = [
  {
    name: "Early Access",
    refs: 0,
    perks: ["Join the waitlist", "Access on launch day"],
    highlight: false,
    accent: "border-[#E8E4E0]",
    badge: "bg-[#F0EDE8] text-[#6B7280]",
  },
  {
    name: "Beta Creator",
    refs: 3,
    perks: ["Skip the queue", "Beta program access", "Early creator badge"],
    highlight: false,
    accent: "border-brand-200",
    badge: "bg-brand-50 text-brand-600",
  },
  {
    name: "Founding Creator",
    refs: 7,
    perks: [
      "Lifetime founding badge",
      "6 months free Pro tier",
      "Direct roadmap input",
      "Founding hall of fame",
    ],
    highlight: true,
    accent: "border-brand-300",
    badge: "bg-brand-500 text-white",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#FAFAF8] overflow-x-hidden">
      {/* Atmospheric floral background — soft bokeh blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
        {/* Sage green bloom — upper left */}
        <div
          className="absolute -top-32 -left-32 w-[600px] h-[600px] rounded-full opacity-20"
          style={{ background: "radial-gradient(circle, #7ba699 0%, transparent 70%)" }}
        />
        {/* Floral red bloom — upper right */}
        <div
          className="absolute -top-16 -right-20 w-[480px] h-[480px] rounded-full opacity-15"
          style={{ background: "radial-gradient(circle, #cf6b64 0%, transparent 70%)" }}
        />
        {/* Brand pink glow — center, behind hero */}
        <div
          className="absolute top-[20vh] left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full opacity-10"
          style={{ background: "radial-gradient(ellipse, #e91e8c 0%, transparent 65%)" }}
        />
        {/* Sage accent — lower right */}
        <div
          className="absolute bottom-[30vh] right-0 w-[400px] h-[400px] rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, #5a8a7e 0%, transparent 70%)" }}
        />
      </div>

      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-[#FAFAF8]/85 backdrop-blur-md border-b border-[#E8E4E0]">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <span className="font-bold text-[1.1rem] tracking-tight text-[#1C1C1E]">OwnedIt</span>
          <Link
            href="/waitlist"
            className="rounded-full bg-[#1C1C1E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2a2a2e] transition-colors"
          >
            Join waitlist
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-36 pb-28 px-5">
        <div className="max-w-4xl mx-auto text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-xs font-semibold text-brand-600 mb-8 tracking-wide uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
            Pre-launch · Founding Creator spots filling
          </span>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-[#1C1C1E] leading-[1.05] text-balance">
            Own your audience.{" "}
            <br className="hidden sm:block" />
            <span
              className="bg-clip-text text-transparent"
              style={{ backgroundImage: "linear-gradient(135deg, #e91e8c 0%, #f53e97 50%, #c4156f 100%)" }}
            >
              Get paid to create.
            </span>
          </h1>

          <p className="mt-7 text-xl leading-relaxed text-[#6B7280] max-w-2xl mx-auto">
            AI writing tools, on-chain audience ownership, and zero platform fees —
            built for the creator who refuses to rent their audience.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/waitlist"
              className="relative rounded-full bg-brand-500 px-10 py-4 text-[1rem] font-semibold text-white glow-brand-sm hover:bg-brand-600 transition-all"
            >
              Claim your spot
              <span className="ml-2 opacity-70">→</span>
            </Link>
            <p className="text-sm text-[#9CA3AF]">
              Free forever · No credit card · Refer 7 → Founding Creator
            </p>
          </div>

          {/* Stat bar */}
          <div className="mt-16 inline-flex flex-wrap items-center justify-center gap-px rounded-2xl border border-[#E8E4E0] bg-white overflow-hidden shadow-sm">
            {[
              { value: "2,400+", label: "on waitlist" },
              { value: "0%", label: "platform cut" },
              { value: "Web3", label: "native ownership" },
            ].map((stat, i) => (
              <div
                key={stat.label}
                className={`px-8 py-5 text-center ${i !== 2 ? "border-r border-[#E8E4E0]" : ""}`}
              >
                <div className="text-2xl font-bold text-[#1C1C1E]">{stat.value}</div>
                <div className="text-xs text-[#9CA3AF] mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits grid */}
      <section className="relative py-24 px-5">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-xl mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold text-[#1C1C1E] mb-4 tracking-tight">
              Everything you need to go independent
            </h2>
            <p className="text-[#6B7280] text-lg leading-relaxed">
              Built for creators who want tools, not landlords.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {BENEFITS.map((b) => (
              <div
                key={b.title}
                className="group rounded-2xl border border-[#E8E4E0] bg-white p-7 hover:border-brand-200 hover:shadow-sm transition-all"
              >
                <span className={`text-xs font-bold tracking-widest uppercase ${b.accent} mb-4 block`}>
                  {b.label}
                </span>
                <h3 className="font-semibold text-[1.05rem] text-[#1C1C1E] mb-2 leading-snug">{b.title}</h3>
                <p className="text-sm text-[#6B7280] leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Referral tiers */}
      <section className="relative py-24 px-5 bg-white border-y border-[#E8E4E0]">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-xl mx-auto mb-14">
            <span className="inline-block rounded-full border border-[#E8E4E0] bg-[#F7F4F1] px-4 py-1.5 text-xs font-semibold text-[#6B7280] mb-6 tracking-wide uppercase">
              Referral program
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#1C1C1E] mb-4 tracking-tight">
              The more you share, the more you unlock
            </h2>
            <p className="text-[#6B7280] leading-relaxed">
              Every referral moves you up the queue and unlocks better launch perks.
              Founding Creator spots are strictly limited.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`relative rounded-2xl border bg-white p-8 ${tier.accent} ${
                  tier.highlight ? "shadow-[0_0_40px_rgba(233,30,140,0.1)]" : ""
                }`}
              >
                {tier.highlight && (
                  <div className="absolute -top-3 left-6 rounded-full bg-brand-500 px-3 py-0.5 text-[10px] font-bold text-white tracking-wider uppercase">
                    Most exclusive
                  </div>
                )}
                <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold mb-5 ${tier.badge}`}>
                  {tier.name}
                </span>
                <div className="text-2xl font-bold text-[#1C1C1E] mb-1">
                  {tier.refs === 0 ? "Join free" : `${tier.refs}+ referrals`}
                </div>
                <ul className="mt-5 space-y-2.5">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2.5 text-sm text-[#374151]">
                      <span className="text-brand-500 font-bold mt-px">✓</span>
                      {perk}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/waitlist"
              className="rounded-full bg-brand-500 px-10 py-4 text-[1rem] font-semibold text-white glow-brand-sm hover:bg-brand-600 transition-all inline-block"
            >
              Get my referral link →
            </Link>
          </div>
        </div>
      </section>

      {/* Social proof */}
      <section className="relative py-24 px-5">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-center text-[#1C1C1E] mb-12 tracking-tight">
            Creators are already excited
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {SOCIAL_PROOF.map((s) => (
              <div
                key={s.handle}
                className="rounded-2xl border border-[#E8E4E0] bg-white p-7"
              >
                <p className="text-[#374151] text-sm leading-relaxed mb-5">
                  &ldquo;{s.quote}&rdquo;
                </p>
                <div>
                  <p className="text-xs font-semibold text-brand-500">{s.handle}</p>
                  <p className="text-xs text-[#9CA3AF] mt-0.5">{s.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative py-28 px-5 bg-[#1C1C1E] overflow-hidden">
        {/* Subtle glow inside dark section */}
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden
          style={{
            background:
              "radial-gradient(ellipse at 50% 0%, rgba(233,30,140,0.18) 0%, transparent 60%)",
          }}
        />
        <div className="relative max-w-2xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-white mb-5 tracking-tight">
            Ready to own it?
          </h2>
          <p className="text-[#9CA3AF] mb-10 text-lg leading-relaxed">
            Join thousands of creators building their independent business on OwnedIt.
            It&apos;s free — and referring just 7 friends makes you a Founding Creator.
          </p>
          <Link
            href="/waitlist"
            className="rounded-full bg-brand-500 px-12 py-5 text-lg font-semibold text-white glow-brand hover:bg-brand-600 transition-all inline-block"
          >
            Join the waitlist — it&apos;s free
          </Link>
          <p className="mt-5 text-sm text-[#6B7280]">No credit card. No spam. Just early access.</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E8E4E0] py-8 px-5 bg-[#FAFAF8]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#9CA3AF]">
          <span className="font-bold text-[#1C1C1E] tracking-tight">OwnedIt</span>
          <span>© {new Date().getFullYear()} OwnedIt · Own your audience.</span>
        </div>
      </footer>
    </main>
  );
}
