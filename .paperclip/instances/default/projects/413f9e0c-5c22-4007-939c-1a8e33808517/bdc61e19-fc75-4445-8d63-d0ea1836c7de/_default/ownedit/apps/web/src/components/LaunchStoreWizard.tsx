"use client";

import { useState } from "react";

interface StoreDeployResult {
  storeAddress: string;
  chainId: number;
  txHash: string;
  explorerUrl: string | null;
}

interface Props {
  /** JWT access token for the authenticated creator. */
  accessToken: string;
  /** Called with the deploy result on success. */
  onSuccess?: (result: StoreDeployResult) => void;
}

type Step = "idle" | "deploying" | "done" | "error";

const BASE_SEPOLIA_CHAIN_ID = 84532;

/**
 * LaunchStoreWizard
 *
 * Guides a creator through deploying their on-chain CreatorStore via the
 * POST /api/web3/deploy-store backend route. The backend covers gas —
 * no wallet interaction required here.
 */
export default function LaunchStoreWizard({ accessToken, onSuccess }: Props) {
  const [step, setStep] = useState<Step>("idle");
  const [result, setResult] = useState<StoreDeployResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleLaunch() {
    setStep("deploying");
    setErrorMsg(null);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
      const res = await fetch(`${apiUrl}/api/web3/deploy-store`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ chainId: BASE_SEPOLIA_CHAIN_ID }),
      });

      const json = await res.json();

      if (!res.ok) {
        // Already deployed is a soft-success — surface the existing address
        if (res.status === 409 && json?.data?.storeAddress) {
          const existing: StoreDeployResult = {
            storeAddress: json.data.storeAddress,
            chainId: json.data.chainId ?? BASE_SEPOLIA_CHAIN_ID,
            txHash: "",
            explorerUrl: null,
          };
          setResult(existing);
          setStep("done");
          onSuccess?.(existing);
          return;
        }
        throw new Error(json?.message ?? "Deployment failed");
      }

      const deployResult: StoreDeployResult = json.data;
      setResult(deployResult);
      setStep("done");
      onSuccess?.(deployResult);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "An unexpected error occurred");
      setStep("error");
    }
  }

  if (step === "idle") {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm">
        <h2 className="mb-2 text-2xl font-bold tracking-tight text-white">Launch your store</h2>
        <p className="mb-6 text-sm text-white/60">
          Deploy your on-chain CreatorStore on Base Sepolia. This gives you a permanent, creator-owned
          smart contract that holds your products and unlockable content — no middlemen.
        </p>
        <ul className="mb-8 space-y-2 text-sm text-white/70">
          <li className="flex items-start gap-2">
            <span className="mt-0.5 text-green-400">✓</span>
            <span>Gas covered by OwnedIt — no ETH needed</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 text-green-400">✓</span>
            <span>Your store address is saved to your profile</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 text-green-400">✓</span>
            <span>Full ERC-1167 minimal proxy — upgradeable implementation</span>
          </li>
        </ul>
        <button
          onClick={handleLaunch}
          className="w-full rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 active:scale-95"
        >
          Launch your store on-chain
        </button>
      </div>
    );
  }

  if (step === "deploying") {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
        <p className="text-sm text-white/70">Deploying your store on Base Sepolia…</p>
        <p className="mt-1 text-xs text-white/40">This usually takes 10–30 seconds.</p>
      </div>
    );
  }

  if (step === "done" && result) {
    return (
      <div className="rounded-2xl border border-green-500/30 bg-green-500/10 p-8">
        <div className="mb-4 flex items-center gap-3">
          <span className="text-3xl">🎉</span>
          <h2 className="text-xl font-bold text-white">Store deployed!</h2>
        </div>
        <p className="mb-4 text-sm text-white/70">
          Your on-chain CreatorStore is live. Share your store address with your community.
        </p>
        <div className="rounded-xl bg-black/30 p-4">
          <p className="mb-1 text-xs font-medium uppercase tracking-widest text-white/40">Store address</p>
          <p className="break-all font-mono text-sm text-green-400">{result.storeAddress}</p>
        </div>
        {result.txHash && (
          <div className="mt-3 rounded-xl bg-black/30 p-4">
            <p className="mb-1 text-xs font-medium uppercase tracking-widest text-white/40">Transaction</p>
            <p className="break-all font-mono text-xs text-white/60">{result.txHash}</p>
          </div>
        )}
        {result.explorerUrl && (
          <a
            href={result.explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-sm text-indigo-400 hover:text-indigo-300"
          >
            View on BaseScan →
          </a>
        )}
      </div>
    );
  }

  // error
  return (
    <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-8">
      <h2 className="mb-2 text-lg font-bold text-white">Deployment failed</h2>
      <p className="mb-4 text-sm text-red-300">{errorMsg}</p>
      <button
        onClick={() => setStep("idle")}
        className="rounded-xl border border-white/10 px-5 py-2 text-sm text-white/70 hover:bg-white/5"
      >
        Try again
      </button>
    </div>
  );
}
