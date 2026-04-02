import type { Metadata } from "next";
import "./globals.css";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://ownedit.xyz";

export const metadata: Metadata = {
  title: {
    default: "OwnedIt — Own Your Audience",
    template: "%s | OwnedIt",
  },
  icons: {
    icon: "/favicon.svg",
    apple: "/icon-512.png",
  },
  description:
    "OwnedIt empowers creators to directly own their audience, monetize their work, and grow across channels using AI and blockchain tools.",
  keywords: ["creator economy", "monetization", "web3", "AI", "audience ownership"],
  openGraph: {
    type: "website",
    title: "OwnedIt — Own Your Audience",
    description: "Creator monetization, AI tools, and on-chain audience ownership — all in one place.",
    siteName: "OwnedIt",
    images: [{ url: `${APP_URL}/splash.png`, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "OwnedIt — Own Your Audience",
    images: [`${APP_URL}/splash.png`],
  },
  // Farcaster miniapp (fc:miniapp) meta tags
  // https://docs.farcaster.xyz/developers/frames/v2/spec#miniapp
  other: {
    "fc:miniapp": JSON.stringify({
      version: "next",
      name: "OwnedIt",
      iconUrl: `${APP_URL}/icon-512.png`,
      splashImageUrl: `${APP_URL}/splash.png`,
      splashBackgroundColor: "#0a0a0a",
      homeUrl: APP_URL,
      webhookUrl: `${APP_URL}/api/farcaster/webhook`,
    }),
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
