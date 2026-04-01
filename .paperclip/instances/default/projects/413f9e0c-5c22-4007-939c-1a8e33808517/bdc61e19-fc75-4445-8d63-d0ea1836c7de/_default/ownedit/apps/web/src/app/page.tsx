export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="max-w-3xl text-center">
        <span className="inline-block rounded-full bg-brand-100 px-4 py-1 text-sm font-medium text-brand-700 mb-6">
          Now in early access
        </span>

        <h1 className="text-5xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-6xl">
          Own your audience.
          <br />
          <span className="text-brand-500">Get paid to create.</span>
        </h1>

        <p className="mt-6 text-lg leading-8 text-gray-600 dark:text-gray-300">
          OwnedIt gives creators AI-powered tools to write, publish, and monetize across
          every channel — while keeping full ownership of their audience on-chain.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <a
            href="/auth/register"
            className="rounded-full bg-brand-500 px-8 py-3 text-base font-semibold text-white shadow-sm hover:bg-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 transition-colors"
          >
            Start for free
          </a>
          <a
            href="/explore"
            className="text-base font-semibold text-gray-900 dark:text-white hover:text-brand-500 transition-colors"
          >
            Explore creators <span aria-hidden="true">→</span>
          </a>
        </div>

        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
          {[
            {
              icon: "✍️",
              title: "AI-powered drafts",
              desc: "Write posts, newsletters, and scripts in your voice with one click.",
            },
            {
              icon: "💸",
              title: "Built-in monetization",
              desc: "Subscriptions, tips, and token-gated content — no third-party cuts.",
            },
            {
              icon: "⛓️",
              title: "On-chain ownership",
              desc: "Your audience lives on a wallet, not a platform's database.",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-white/5 p-6 backdrop-blur"
            >
              <div className="text-3xl mb-3">{feature.icon}</div>
              <h3 className="font-semibold text-gray-900 dark:text-white">{feature.title}</h3>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
