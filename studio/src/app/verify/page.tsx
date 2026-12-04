"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  LogOut,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Upload,
  Wallet,
} from "lucide-react";
import { DsrnMascot } from "@/components/DsrnMascot";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CopyButton,
  ErrorBanner,
  UnavailableState,
  truncateHex,
} from "@/components/ui";
import { useStudio } from "@/lib/store";
import { publishCapsuleWithBrowserWallet } from "@/lib/wallet";
import type { OnChainRecordView } from "@/lib/studioTypes";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";

interface VerifyResponse {
  ok: boolean;
  error?: string;
  verification?: {
    valid: boolean;
    schemaValid: boolean;
    hashMatches: boolean;
    expectedHash: string | null;
    computedHash: string | null;
    errors: string[];
  };
  capsule?: ReplayCapsuleV1 | null;
  capsuleIdBytes32?: `0x${string}` | null;
}

interface RegistryVerifyResponse {
  ok: boolean;
  error?: string;
  registryAddress?: `0x${string}`;
  report?: {
    verified: boolean;
    existsOnChain: boolean;
    onChainRecord: OnChainRecordView | null;
    checks: {
      manifestHashMatches: boolean;
      processorMatches: boolean;
      circuitIdMatches: boolean;
      modelVersionMatches: boolean;
      chainIdMatches: boolean;
    };
    errors: string[];
  };
}

function VerifyPageInner() {
  const searchParams = useSearchParams();
  const capsuleParam = searchParams.get("capsule");
  const demoParam = searchParams.get("demo");

  const {
    capsules,
    getCapsuleById,
    effectiveRegistryAddress,
    markCapsulePublished,
    walletAddress,
    walletChainId,
    walletError,
    connectWallet,
    disconnectWallet,
    switchToXLayer,
  } = useStudio();

  const [jsonText, setJsonText] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyRes, setVerifyRes] = useState<VerifyResponse | null>(null);
  const [verifyErr, setVerifyErr] = useState<string | null>(null);

  const [reReplaying, setReReplaying] = useState(false);
  const [reReplayResult, setReReplayResult] = useState<{
    deterministicMatch: boolean;
    expectedDiffs: number;
    observedDiffs: number;
    divergenceMatches: boolean;
    blockNumber?: string;
  } | null>(null);

  const [publishing, setPublishing] = useState(false);
  const [publishTx, setPublishTx] = useState<{
    txHash: `0x${string}`;
    blockNumber: string;
  } | null>(null);
  const [publishErr, setPublishErr] = useState<string | null>(null);

  const [checkingChain, setCheckingChain] = useState(false);
  const [chainReport, setChainReport] = useState<RegistryVerifyResponse | null>(
    null,
  );
  const [chainErr, setChainErr] = useState<string | null>(null);

  const runVerifyJson = async (text: string) => {
    if (!text.trim()) return;
    setVerifying(true);
    setVerifyErr(null);
    setReReplayResult(null);
    setChainReport(null);
    setChainErr(null);
    try {
      const res = await fetch("/api/capsule/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ capsuleJson: text }),
      });
      const data = (await res.json()) as VerifyResponse;
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Verification request failed");
      }
      setVerifyRes(data);
    } catch (err) {
      setVerifyErr(err instanceof Error ? err.message : String(err));
    } finally {
      setVerifying(false);
    }
  };

  const [loadingDemo, setLoadingDemo] = useState(false);

  const loadPublishedXLayerDemo = async () => {
    setLoadingDemo(true);
    setVerifyErr(null);
    try {
      const res = await fetch("/api/demo-capsule", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.capsule) {
        throw new Error(data.error || "Published demo capsule unavailable");
      }
      const pretty = JSON.stringify(data.capsule, null, 2);
      setJsonText(pretty);
      await runVerifyJson(pretty);
    } catch (err) {
      setVerifyErr(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingDemo(false);
    }
  };

  useEffect(() => {
    if (demoParam === "published") {
      void loadPublishedXLayerDemo();
      return;
    }
    if (!capsuleParam) return;
    const entry = getCapsuleById(capsuleParam);
    if (entry) {
      const pretty = JSON.stringify(entry.capsule, null, 2);
      setJsonText(pretty);
      void runVerifyJson(pretty);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capsuleParam, demoParam, getCapsuleById]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setJsonText(text);
    void runVerifyJson(text);
  };

  const handleSimulateTamper = () => {
    if (!verifyRes?.capsule) return;
    const tampered = structuredClone(
      verifyRes.capsule,
    ) as unknown as Record<string, unknown>;
    const observed = tampered.observed as {
      clients?: { clientB?: { score?: number } };
    };
    if (observed?.clients?.clientB && typeof observed.clients.clientB.score === "number") {
      observed.clients.clientB.score += 1;
    } else {
      tampered.created_at = new Date().toISOString();
    }
    const text = JSON.stringify(tampered, null, 2);
    setJsonText(text);
    void runVerifyJson(text);
  };

  const handleReReplay = async () => {
    if (!verifyRes?.capsule) return;
    setReReplaying(true);
    setVerifyErr(null);
    try {
      const res = await fetch("/api/capsule/re-replay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          capsule: verifyRes.capsule,
          mode: "xlayer-live",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.report) {
        throw new Error(data.error || "Re-replay failed");
      }
      setReReplayResult({
        deterministicMatch: data.report.deterministicMatch,
        expectedDiffs: data.report.expectedStateDiffs.length,
        observedDiffs: data.report.observedStateDiffs.length,
        divergenceMatches: data.report.divergenceMatches,
        blockNumber: data.report.replayResult?.referenceModel?.block_number,
      });
    } catch (err) {
      setVerifyErr(err instanceof Error ? err.message : String(err));
    } finally {
      setReReplaying(false);
    }
  };

  const handlePublishToXLayer = async () => {
    if (!walletAddress) {
      setPublishErr(
        "Connect an EVM wallet (OKX Wallet or MetaMask) before signing an X Layer anchoring transaction.",
      );
      return;
    }
    if (walletChainId !== 196) {
      setPublishErr(
        "Switch your connected wallet to X Layer Mainnet (Chain ID 196) before anchoring this capsule.",
      );
      return;
    }
    if (
      !effectiveRegistryAddress ||
      !verifyRes?.capsule ||
      !verifyRes.capsuleIdBytes32 ||
      !verifyRes.verification?.valid
    ) {
      return;
    }
    setPublishing(true);
    setPublishErr(null);
    try {
      const res = await publishCapsuleWithBrowserWallet({
        registryAddress: effectiveRegistryAddress,
        capsule: verifyRes.capsule,
        capsuleIdBytes32: verifyRes.capsuleIdBytes32,
      });
      setPublishTx(res);
      markCapsulePublished(
        verifyRes.capsule.capsule_id,
        res.txHash,
        effectiveRegistryAddress,
      );
    } catch (err) {
      setPublishErr(err instanceof Error ? err.message : String(err));
    } finally {
      setPublishing(false);
    }
  };

  const handleVerifyOnChain = async () => {
    if (!effectiveRegistryAddress || !verifyRes?.capsule) return;
    setCheckingChain(true);
    setChainErr(null);
    setChainReport(null);
    try {
      const res = await fetch("/api/registry/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          capsule: verifyRes.capsule,
          registryAddress: effectiveRegistryAddress,
        }),
      });
      const data = (await res.json()) as RegistryVerifyResponse;
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Onchain verification failed");
      }
      setChainReport(data);
    } catch (err) {
      setChainErr(err instanceof Error ? err.message : String(err));
    } finally {
      setCheckingChain(false);
    }
  };

  const activeCapsule = verifyRes?.capsule ?? null;
  const v = verifyRes?.verification ?? null;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
      <Breadcrumbs
        items={[
          { label: "Studio", href: "/studio" },
          { label: "Verify & Publish" },
        ]}
      />

      <div className="flex items-center justify-between gap-6 border-b border-[#2A2720] pb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F1E8] sm:text-3xl">
            Verify a Replay Capsule &amp; Publish Proof
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-6 text-[#A5A195]">
            Confirm a capsule file hasn&apos;t been altered, re-run it live on X
            Layer TapeOut to verify the exact same outcome, and check or publish
            its permanent fingerprint on X Layer.
          </p>
        </div>
        <DsrnMascot
          mood={
            verifying || reReplaying || publishing || checkingChain
              ? "working"
              : (v && !v.valid) || Boolean(verifyErr || publishErr || chainErr)
                ? "concerned"
                : Boolean(publishTx) ||
                    Boolean(chainReport?.report?.verified) ||
                    Boolean(reReplayResult?.deterministicMatch) ||
                    Boolean(v?.valid)
                  ? "happy"
                  : "searching"
          }
          size={68}
          className="hidden shrink-0 sm:inline-flex"
        />
      </div>

      {/* Input Panel */}
      <Card className="mt-8 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[#F5F1E8]">
              Capsule Manifest Input
            </span>
            {capsules.length > 0 && (
              <select
                aria-label="Load session capsule"
                defaultValue=""
                onChange={(e) => {
                  const found = getCapsuleById(e.target.value);
                  if (found) {
                    const pretty = JSON.stringify(found.capsule, null, 2);
                    setJsonText(pretty);
                    void runVerifyJson(pretty);
                  }
                }}
                className="h-8 rounded-lg border border-[#302D25] bg-[#0A0A09] px-2.5 font-mono text-xs text-[#D4D4E2] focus:border-[#F2A900] focus:outline-none"
              >
                <option value="" disabled>
                  Load from session ({capsules.length})
                </option>
                {capsules.map((c) => (
                  <option
                    key={c.capsule.capsule_id}
                    value={c.capsule.capsule_id}
                  >
                    {c.capsule.capsule_id}
                  </option>
                ))}
              </select>
            )}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#38342B] bg-[#1B1A16] px-3.5 py-2 text-xs font-medium text-[#E2E2EE] hover:border-[#F2A900]">
            <Upload className="h-3.5 w-3.5" />
            Upload .rcap / .json
            <input
              type="file"
              accept=".rcap,.json,application/json"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
          </label>
        </div>

        <textarea
          rows={9}
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          placeholder="Paste a Replay Capsule v1 JSON payload, upload a .rcap or .capsule.json file, or select a session capsule above..."
          className="mt-4 w-full rounded-lg border border-[#302D25] bg-[#0A0A09] p-4 font-mono text-xs text-[#E2E2EE] placeholder:text-[#5A5A70] focus:border-[#F2A900] focus:outline-none"
        />

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button
            onClick={() => void runVerifyJson(jsonText)}
            loading={verifying}
            disabled={!jsonText.trim()}
          >
            <ShieldCheck className="h-4 w-4" />
            Check File Fingerprint (SHA-256)
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={loadingDemo}
            onClick={() => void loadPublishedXLayerDemo()}
          >
            <XLayerMark size={12} className="text-[#F5F1E8]" />
            Load Published X Layer Capsule (#77602759)
          </Button>
          {activeCapsule && v?.valid && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleSimulateTamper}
            >
              Test Tamper Detection
            </Button>
          )}
          {capsules.length === 0 && (
            <Link href="/replay">
              <Button variant="ghost" size="sm">
                Need a capsule? Capture one in Replay Studio
              </Button>
            </Link>
          )}
        </div>
      </Card>

      {verifyErr && (
        <div className="mt-5">
          <ErrorBanner title="Verification error" message={verifyErr} />
        </div>
      )}

      {/* 3-Stage Verification Output */}
      {v && (
        <div className="mt-8 space-y-6">
          {/* Stage 1: Offchain Schema + Canonical Hash */}
          <Card
            className={`p-6 ${
              v.valid
                ? "border-[#25B47A]/40 bg-[#25B47A]/[0.06]"
                : "border-[#E65B48]/45 bg-[#E65B48]/[0.07]"
            }`}
          >
            <div className="flex items-start gap-3">
              {v.valid ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#25B47A]" />
              ) : (
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#E65B48]" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#F5F1E8]">
                    1. File Tamper Check (SHA-256 Fingerprint)
                  </h2>
                  <Badge tone={v.valid ? "success" : "error"}>
                    {v.valid ? "Integrity Verified" : "Integrity Failed"}
                  </Badge>
                </div>

                <div className="mt-3 grid gap-2 font-mono text-xs sm:grid-cols-2">
                  <div className="rounded-lg border border-[#2A2720] bg-[#0A0A09] p-2.5">
                    <div className="text-[10px] text-[#787366]">
                      DECLARED MANIFEST HASH
                    </div>
                    <div className="mt-1 break-all text-[#D4D4E2]">
                      {v.expectedHash ?? "Missing"}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#2A2720] bg-[#0A0A09] p-2.5">
                    <div className="text-[10px] text-[#787366]">
                      RECOMPUTED CANONICAL SHA-256
                    </div>
                    <div
                      className={`mt-1 break-all ${
                        v.hashMatches ? "text-[#6EE7B7]" : "text-[#FCA5A5]"
                      }`}
                    >
                      {v.computedHash ?? "Not computed"}
                    </div>
                  </div>
                </div>

                {v.errors.length > 0 && (
                  <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-[#FECACA]">
                    {v.errors.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </Card>

          {/* Stage 2: Live X Layer TapeOut Re-Replay */}
          {activeCapsule && (
            <Card className="p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-[#F5F1E8]">
                    <TapeOutMark size={15} className="text-[#FFBD45]" />
                    2. Live Re-Replay Check (TapeOut Circuit on X Layer)
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-[#A5A195]">
                    Re-runs the recorded events against live TapeOut circuit{" "}
                    <span className="font-mono text-[#FFBD45]">
                      CPU[41] #{activeCapsule.reference_model.circuit_id}
                    </span>{" "}
                    to confirm anyone gets the exact same result.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void handleReReplay()}
                  loading={reReplaying}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Run Live Re-Replay
                </Button>
              </div>

              {reReplayResult && (
                <div
                  className={`mt-4 rounded-lg border p-3.5 text-xs ${
                    reReplayResult.deterministicMatch
                      ? "border-[#25B47A]/35 bg-[#25B47A]/[0.07] text-[#D1FAE5]"
                      : "border-[#E65B48]/40 bg-[#E65B48]/[0.08] text-[#FECACA]"
                  }`}
                >
                  <div className="font-semibold">
                    {reReplayResult.deterministicMatch
                      ? "Deterministic Match Verified on Live X Layer"
                      : "Re-Replay Mismatch Detected (Capsule integrity or state drifted)"}
                  </div>
                  <div className="mt-1 font-mono text-[11px]">
                    expectedDiffs={reReplayResult.expectedDiffs} · observedDiffs=
                    {reReplayResult.observedDiffs} · divergenceMatches=
                    {String(reReplayResult.divergenceMatches)}
                    {reReplayResult.blockNumber
                      ? ` · X Layer block #${reReplayResult.blockNumber}`
                      : ""}
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* Stage 3: X Layer DsrnRegistry Publication & Read-Back */}
          {activeCapsule && (
            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-[#F5F1E8]">
                    <XLayerMark size={14} className="text-[#F5F1E8]" />
                    3. X Layer Onchain Proof & Publishing
                  </h2>
                  <p className="mt-0.5 text-xs text-[#A5A195]">
                    Proves when this capsule fingerprint and circuit reference
                    were published on X Layer—while the actual file verification
                    happens independently in Steps 1 & 2 above.
                  </p>
                </div>
                {effectiveRegistryAddress ? (
                  <Badge tone="violet">
                    {truncateHex(effectiveRegistryAddress, 8, 6)}
                  </Badge>
                ) : (
                  <Badge tone="warning">Registry Not Deployed</Badge>
                )}
              </div>

              {!effectiveRegistryAddress ? (
                <div className="mt-4">
                  <UnavailableState
                    title="X Layer DsrnRegistry awaiting OKB deployment"
                    description="Publish and onchain read-back require deploying DsrnRegistry.sol to X Layer mainnet (estimated gas ~0.000056 OKB). Run `DEPLOYER_PRIVATE_KEY=0x... npm run deploy:xlayer` once funded, or set a deployed contract address in Settings."
                    action={
                      <Link href="/settings">
                        <Button size="sm" variant="secondary">
                          Configure Registry Address in Settings
                        </Button>
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="rounded-lg border border-[#2A2720] bg-[#0A0A09] p-3 font-mono text-xs text-[#C4C4D4]">
                    <div>Registry: {effectiveRegistryAddress}</div>
                    <div className="mt-1">
                      capsuleId (bytes32): {verifyRes?.capsuleIdBytes32}
                    </div>
                  </div>

                  {/* Strict Wallet Gate for X Layer Anchoring Transactions */}
                  <div
                    className={`rounded-lg border p-3.5 text-xs ${
                      walletAddress && walletChainId === 196
                        ? "border-[#25B47A]/30 bg-[#25B47A]/[0.05] text-[#D1FAE5]"
                        : "border-[#F2A900]/35 bg-[#F2A900]/[0.07] text-[#FFBD45]"
                    }`}
                  >
                    {!walletAddress ? (
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div>
                          <div className="font-semibold text-[#F5F1E8]">
                            Wallet required to anchor on X Layer
                          </div>
                          <p className="mt-0.5 text-[#C4C4D4]">
                            Anchoring a capsule commitment calls{" "}
                            <span className="font-mono text-[#FFBD45]">
                              DsrnRegistry.publishCapsule
                            </span>{" "}
                            and requires signing an X Layer (196) transaction
                            with OKX Wallet or MetaMask.
                          </p>
                        </div>
                      </div>
                    ) : walletChainId !== 196 ? (
                      <div>
                        <div className="font-semibold text-[#F5F1E8]">
                          Wrong network (Chain ID {walletChainId ?? "unknown"})
                        </div>
                        <p className="mt-0.5 text-[#C4C4D4]">
                          Connected as{" "}
                          <span className="font-mono text-[#FFBD45]">
                            {truncateHex(walletAddress, 8, 6)}
                          </span>
                          . Switch to X Layer Mainnet (Chain ID 196) to sign and
                          anchor.
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          Ready to anchor from{" "}
                          <span className="font-mono font-semibold text-white">
                            {truncateHex(walletAddress, 8, 6)}
                          </span>{" "}
                          on X Layer Mainnet (196)
                        </span>
                        <div className="flex items-center gap-2">
                          <Badge tone="success">Wallet Ready</Badge>
                          <button
                            type="button"
                            onClick={disconnectWallet}
                            className="inline-flex items-center gap-1 rounded border border-[#302D25] px-2 py-0.5 font-mono text-[11px] text-[#A5A195] transition-colors hover:border-[#E65B48]/70 hover:text-[#E65B48] cursor-pointer"
                          >
                            <LogOut className="h-3 w-3" />
                            Disconnect
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {walletError && (
                    <ErrorBanner title="Wallet error" message={walletError} />
                  )}
                  {publishErr && (
                    <ErrorBanner title="Publish failed" message={publishErr} />
                  )}
                  {chainErr && (
                    <ErrorBanner
                      title="Registry read failed"
                      message={chainErr}
                    />
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    {!walletAddress ? (
                      <Button
                        size="sm"
                        onClick={() => void connectWallet()}
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        Connect Wallet to Anchor on X Layer
                      </Button>
                    ) : walletChainId !== 196 ? (
                      <Button
                        size="sm"
                        onClick={() => void switchToXLayer()}
                      >
                        Switch Wallet to X Layer (196)
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => void handlePublishToXLayer()}
                        loading={publishing}
                        disabled={!v.valid}
                      >
                        <Send className="h-3.5 w-3.5" />
                        Anchor Commitment on X Layer (Sign Tx)
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleVerifyOnChain()}
                      loading={checkingChain}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Check Onchain Record
                    </Button>
                  </div>

                  {publishTx && (
                    <div className="rounded-lg border border-[#25B47A]/35 bg-[#25B47A]/[0.07] p-3.5 font-mono text-xs text-[#D1FAE5]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          Published at block #{publishTx.blockNumber}:{" "}
                          {truncateHex(publishTx.txHash, 14, 10)}
                        </span>
                        <div className="flex items-center gap-2">
                          <CopyButton value={publishTx.txHash} label="Copy Tx" />
                          <a
                            href={`https://www.oklink.com/xlayer/tx/${publishTx.txHash}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 underline"
                          >
                            OKLink <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  {chainReport?.report && (
                    <div
                      className={`rounded-lg border p-4 text-xs ${
                        chainReport.report.verified
                          ? "border-[#25B47A]/40 bg-[#25B47A]/[0.07]"
                          : "border-[#E65B48]/40 bg-[#E65B48]/[0.07]"
                      }`}
                    >
                      <div className="font-semibold text-[#F5F1E8]">
                        {chainReport.report.verified
                          ? "Onchain X Layer Commitment Verified"
                          : "Onchain Commitment Verification Failed"}
                      </div>
                      {chainReport.report.onChainRecord && (
                        <div className="mt-2 grid gap-1.5 font-mono text-[11px] text-[#D4D4E2] sm:grid-cols-2">
                          <div>
                            Publisher:{" "}
                            {truncateHex(
                              chainReport.report.onChainRecord.publisher,
                              10,
                              6,
                            )}
                          </div>
                          <div>
                            Block: #{chainReport.report.onChainRecord.blockNumber}
                          </div>
                          <div>
                            Version: v
                            {chainReport.report.onChainRecord.capsuleVersion}
                          </div>
                          <div>
                            Chain ID:{" "}
                            {chainReport.report.onChainRecord.tapeoutChainId}
                          </div>
                        </div>
                      )}
                      {chainReport.report.errors.length > 0 && (
                        <ul className="mt-2 list-disc pl-4 text-[#FECACA]">
                          {chainReport.report.errors.map((e, i) => (
                            <li key={i}>{e}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#A5A195]">
          Loading Verifier...
        </div>
      }
    >
      <VerifyPageInner />
    </Suspense>
  );
}
