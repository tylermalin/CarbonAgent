import Link from "next/link";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Connect and detect",
    body: "Securely connect your wallet and review detected assets.",
  },
  {
    step: "02",
    title: "Assign and define",
    body: "Choose trusted people and assign access now or inheritance later.",
  },
  {
    step: "03",
    title: "Activate continuity",
    body: "Set trigger rules so transfer can happen when conditions are met.",
  },
];

const HOOKS = [
  "You don't own what dies with you.",
  "Access is convenience, not ownership.",
  "Ownership breaks where transfer is missing.",
  "If no one can inherit, you rented control.",
  "Real ownership includes what happens after you.",
];

const OFFER_TIERS = [
  {
    name: "Founding Access",
    price: "$49 one-time",
    points: [
      "Priority onboarding + early feature access",
      "Locked pricing for first 12 months",
      "Founding badge + private updates channel",
    ],
  },
  {
    name: "Lifetime Control Plan",
    price: "$299 one-time · limited seats",
    points: [
      "All Founding Access benefits",
      "Lifetime core plan access",
      "Future inheritance automation module included",
      "One guided setup session included",
    ],
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#fbfaf8] text-[#1a1a1a]">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
        <div className="absolute -top-48 -left-48 h-[520px] w-[520px] rounded-full bg-[#cbb68a]/15 blur-3xl" />
        <div className="absolute top-[12rem] right-[-10rem] h-[460px] w-[460px] rounded-full bg-[#d9d2c6]/35 blur-3xl" />
      </div>

      <nav className="sticky top-0 z-40 border-b border-[#e9e4db] bg-[#fbfaf8]/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <span className="text-lg font-semibold tracking-tight">OwnedIt</span>
          <Link
            href="/waitlist"
            className="rounded-full bg-[#111111] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#222222]"
          >
            Reserve Founding Access
          </Link>
        </div>
      </nav>

      <section className="px-5 pb-16 pt-20 sm:pt-28">
        <div className="mx-auto max-w-5xl">
          <p className="mb-5 inline-flex rounded-full border border-[#dfd8c9] bg-[#f4f1ea] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#6f6655]">
            Pre-order · Founding users only
          </p>
          <h1 className="max-w-4xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            If you can't transfer it, you don't own it.
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-[#4c4c4c] sm:text-xl">
            OwnedIt gives you clear control over digital assets now and reliable transfer when life changes.
            Possession is temporary. Ownership is durable.
          </p>

          <div className="mt-10 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <Link
              href="/waitlist"
              className="rounded-full bg-[#111111] px-8 py-3 text-sm font-semibold text-white transition hover:bg-[#222222]"
            >
              Reserve Founding Access
            </Link>
            <p className="text-sm text-[#666666]">
              14-day refund guarantee · Non-custodial architecture · Limited seats
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-[#ebe7df] bg-white px-5 py-16">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-2">
          <article className="rounded-2xl border border-[#ebe7df] bg-[#faf9f6] p-8">
            <h2 className="text-2xl font-semibold tracking-tight">The problem</h2>
            <p className="mt-3 text-[#4f4f4f]">
              You can see assets and trade assets. But if access is lost, unmanaged value often becomes inaccessible.
              Keys in hand still does not guarantee continuity.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-[#555555]">
              <li>Visibility is not continuity.</li>
              <li>Keys are not a succession plan.</li>
              <li>Recovery hacks are not governance.</li>
            </ul>
          </article>

          <article className="rounded-2xl border border-[#ebe7df] bg-[#faf9f6] p-8">
            <h2 className="text-2xl font-semibold tracking-tight">Ownership reframed</h2>
            <p className="mt-3 text-[#4f4f4f]">Ownership is not possession. Ownership is control plus transferability.</p>
            <p className="mt-3 text-[#4f4f4f]">
              OwnedIt helps you map assets, define who gets access, and set rules for when transfer happens.
            </p>
            <p className="mt-4 text-sm font-medium text-[#6f6655]">No crypto jargon. No legal maze. No fragile workflows.</p>
          </article>
        </div>
      </section>

      <section className="px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-semibold tracking-tight">How it works</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <article key={item.step} className="rounded-2xl border border-[#ebe7df] bg-white p-6">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#8a7b5d]">{item.step}</p>
                <h3 className="mt-2 text-lg font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm text-[#555555]">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-[#ebe7df] bg-white px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-semibold tracking-tight">Founding pre-purchase</h2>
          <p className="mt-3 max-w-3xl text-[#505050]">
            Validate demand now, secure high-signal users, and reward trusted referrals. Pricing increases when the
            launch window closes.
          </p>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {OFFER_TIERS.map((tier) => (
              <article key={tier.name} className="rounded-2xl border border-[#e5dfd2] bg-[#faf9f6] p-6">
                <h3 className="text-xl font-semibold">{tier.name}</h3>
                <p className="mt-1 text-sm font-medium text-[#8a7b5d]">{tier.price}</p>
                <ul className="mt-4 space-y-2 text-sm text-[#4f4f4f]">
                  {tier.points.map((point) => (
                    <li key={point}>- {point}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-[#e5dfd2] bg-[#f6f3ec] p-6 text-sm text-[#4f4f4f]">
            <p className="font-semibold text-[#2d2d2d]">Referral unlocks</p>
            <p className="mt-2">1 referral: fast-track activation · 3 referrals: priority onboarding · 5 referrals: bonus module unlock</p>
          </div>
        </div>
      </section>

      <section className="px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-semibold tracking-tight">Message hooks</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {HOOKS.map((hook) => (
              <p key={hook} className="rounded-xl border border-[#ebe7df] bg-white px-4 py-3 text-sm text-[#4f4f4f]">
                {hook}
              </p>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#111111] px-5 py-20 text-white">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-4xl font-semibold tracking-tight">Own what you built. Keep it transferable.</h2>
          <p className="mx-auto mt-4 max-w-2xl text-[#c9c9c9]">
            Founding access is limited. Join early, lock your pricing, and activate continuity before crisis forces it.
          </p>
          <Link
            href="/waitlist"
            className="mt-8 inline-block rounded-full bg-white px-8 py-3 text-sm font-semibold text-[#111111] transition hover:bg-[#ececec]"
          >
            Become a Founding User
          </Link>
        </div>
      </section>
    </main>
  );
}
