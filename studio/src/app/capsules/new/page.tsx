"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  FileJson,
  Play,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  ErrorBanner,
  Tabs,
  truncateHex,
} from "@/components/ui";
import { useStudio } from "@/lib/store";
import type { GameCapsule, GameReplayResult } from "@/lib/studioTypes";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";

type WizardTab = "capture" | "import";

function NewCapsuleWizardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab: WizardTab =
    searchParams.get("tab") === "import" ? "import" : "capture";

  const { status, capsules, saveCapsule } = useStudio();

  const [tab, setTab] = useState<WizardTab>(initialTab);
  const [injectDesyncBug, setInjectDesyncBug] = useState(true);
  const [mode, setMode] = useState<"xlayer-live" | "local-tap02">(
    "xlayer-live",
  );
  const [customId, setCustomId] = useState("");
  const [parentId, setParentId] = useState("");

  const [running, setRunning] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [capturedResult, setCapturedResult] = useState<{
    capsule: GameCapsule;
    capsuleIdBytes32: `0x${string}`;
  } | null>(null);

  // Import state
  const [jsonInput, setJsonInput] = useState("");
  const [verifyingImport, setVerifyingImport] = useState(false);
  const [importReport, setImportReport] = useState<{
    verification: {
      valid: boolean;
      schemaValid: boolean;
      hashMatches: boolean;
      expectedHash: string | null;
      computedHash: string | null;
      errors: string[];
    };
    capsule: ReplayCapsuleV1 | null;
    capsuleIdBytes32: `0x${string}` | null;
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleCapture = async () => {
    setRunning(true);
    setCaptureError(null);
    try {
      const res = await fetch("/api/replay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          injectDesyncBug,
          mode,
          capsuleId: customId.trim() || undefined,
          parentCapsuleId: parentId.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        replay?: GameReplayResult;
        capsule?: GameCapsule;
        capsuleIdBytes32?: `0x${string}`;
      };
      if (!res.ok || !data.ok || !data.capsule || !data.capsuleIdBytes32) {
        throw new Error(data.error || "Failed to capture scenario");
      }

      saveCapsule({
        capsule: data.capsule,
        capsuleIdBytes32: data.capsuleIdBytes32,
        replay: data.replay,
        source: "captured",
        savedAt: new Date().toISOString(),
      });
      setCapturedResult({
        capsule: data.capsule,
        capsuleIdBytes32: data.capsuleIdBytes32,
      });
    } catch (err) {
      setCaptureError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setJsonInput(text);
    setImportReport(null);
    setImportError(null);
  };

  const handleValidateImport = async () => {
    setVerifyingImport(true);
    setImportError(null);
    setImportReport(null);
    try {
      const res = await fetch("/api/capsule/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ capsuleJson: jsonInput }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Import validation failed");
      }
      setImportReport(data);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
    } finally {
      setVerifyingImport(false);
    }
  };

  const handleSaveImported = () => {
    if (!importReport?.verification.valid || !importReport.capsule || !importReport.capsuleIdBytes32) {
      return;
    }
    saveCapsule({
      capsule: importReport.capsule,
      capsuleIdBytes32: importReport.capsuleIdBytes32,
      source: "imported",
      savedAt: new Date().toISOString(),
    });
    router.push(
      `/capsules/${encodeURIComponent(importReport.capsule.capsule_id)}`,
    );
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Studio", href: "/studio" },
          { label: "Capsules", href: "/capsules" },
          { label: "Create / Import" },
        ]}
      />

      <h1 className="text-2xl font-bold text-[#F4F4F8] sm:text-3xl">
        Create or Import a Replay Capsule
      </h1>
      <p className="mt-1 text-sm text-[#A1A1B5]">
        Run the built-in multiplayer bug demo against a live TapeOut circuit on
        X Layer to generate a new capsule, or upload an existing `.capsule.json`
        file to inspect and verify it.
      </p>

      <Tabs<WizardTab>
        className="mt-6"
        value={tab}
        onChange={setTab}
        items={[
          { id: "capture", label: "Capture Scenario" },
          { id: "import", label: "Import Capsule JSON" },
        ]}
      />

      {tab === "capture" ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#F4F4F8]">
                  Scenario Configuration
                </h2>
                <Badge tone="violet">dsrn.game-state.v1</Badge>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#C4C4D4]">
                    Client Behavior Variant
                  </label>
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setInjectDesyncBug(true)}
                      className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                        injectDesyncBug
                          ? "border-[#8B5CF6] bg-[#8B5CF6]/12"
                          : "border-[#232334] bg-[#161620] hover:border-[#34344D]"
                      }`}
                    >
                      <div className="text-xs font-semibold text-[#F4F4F8]">
                        Desync Bug Active
                      </div>
                      <p className="mt-1 text-[11px] text-[#A1A1B5]">
                        clientB applies duplicate event-4 (inventory.used)
                        without deduplication.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setInjectDesyncBug(false)}
                      className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                        !injectDesyncBug
                          ? "border-[#10B981] bg-[#10B981]/10"
                          : "border-[#232334] bg-[#161620] hover:border-[#34344D]"
                      }`}
                    >
                      <div className="text-xs font-semibold text-[#F4F4F8]">
                        Fixed Regression
                      </div>
                      <p className="mt-1 text-[11px] text-[#A1A1B5]">
                        Both clients deduplicate events; expected and observed
                        match cleanly.
                      </p>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C4C4D4]">
                    TapeOut Reference Evaluation Mode
                  </label>
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setMode("xlayer-live")}
                      className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                        mode === "xlayer-live"
                          ? "border-[#8B5CF6] bg-[#8B5CF6]/12"
                          : "border-[#232334] bg-[#161620] hover:border-[#34344D]"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F8]">
                        <XLayerMark size={13} className="text-[#F4F4F8]" />
                        Live X Layer Circuit (Onchain)
                      </div>
                      <p className="mt-1 text-[11px] text-[#A1A1B5]">
                        Evaluates every step directly on X Layer TapeOut CPU[41]
                        #6 and double-checks locally.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMode("local-tap02")}
                      className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                        mode === "local-tap02"
                          ? "border-[#8B5CF6] bg-[#8B5CF6]/12"
                          : "border-[#232334] bg-[#161620] hover:border-[#34344D]"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F8]">
                        <TapeOutMark size={14} className="text-[#C4B5FD]" />
                        Fast Local Circuit Check
                      </div>
                      <p className="mt-1 text-[11px] text-[#A1A1B5]">
                        Runs the exact circuit blueprint fetched from X Layer
                        locally for rapid testing.
                      </p>
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="capsule-id-input"
                      className="block text-xs font-medium text-[#C4C4D4]"
                    >
                      Capsule ID (optional)
                    </label>
                    <input
                      id="capsule-id-input"
                      type="text"
                      value={customId}
                      onChange={(e) => setCustomId(e.target.value)}
                      placeholder="Auto-generated UUID"
                      className="mt-1.5 h-9 w-full rounded-lg border border-[#232334] bg-[#0E0E15] px-3 font-mono text-xs text-[#F4F4F8] placeholder:text-[#6F6F85] focus:border-[#8B5CF6] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="parent-id-select"
                      className="block text-xs font-medium text-[#C4C4D4]"
                    >
                      Parent Capsule (optional lineage)
                    </label>
                    <select
                      id="parent-id-select"
                      value={parentId}
                      onChange={(e) => setParentId(e.target.value)}
                      className="mt-1.5 h-9 w-full rounded-lg border border-[#232334] bg-[#0E0E15] px-3 font-mono text-xs text-[#F4F4F8] focus:border-[#8B5CF6] focus:outline-none"
                    >
                      <option value="">None (Root Capsule v1)</option>
                      {capsules.map((c) => (
                        <option
                          key={c.capsule.capsule_id}
                          value={c.capsule.capsule_id}
                        >
                          {c.capsule.capsule_id}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button
                  onClick={() => void handleCapture()}
                  loading={running}
                >
                  <Play className="h-4 w-4" />
                  {mode === "xlayer-live"
                    ? "Capture & Run Live on X Layer"
                    : "Capture & Run Locally"}
                </Button>
              </div>
            </Card>

            {captureError && (
              <ErrorBanner title="Capture failed" message={captureError} />
            )}

            {capturedResult && (
              <Card className="border-[#10B981]/40 bg-[#10B981]/[0.06] p-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[#A7F3D0]">
                      Replay Capsule v1 Created & Saved
                    </div>
                    <div className="mt-2 space-y-1 font-mono text-xs text-[#D4D4E2]">
                      <div>
                        ID: {capturedResult.capsule.capsule_id}
                      </div>
                      <div className="break-all">
                        Manifest SHA-256:{" "}
                        {capturedResult.capsule.integrity.manifest_hash}
                      </div>
                      <div>
                        Result:{" "}
                        {capturedResult.capsule.divergence_summary.has_divergence
                          ? `First divergence at event #${capturedResult.capsule.divergence_summary.first_divergent_sequence} (${capturedResult.capsule.divergence_summary.first_divergent_event_id})`
                          : "No divergence detected"}
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link
                        href={`/replay?capsule=${encodeURIComponent(capturedResult.capsule.capsule_id)}`}
                      >
                        <Button size="sm">Open in Replay Studio</Button>
                      </Link>
                      <Link
                        href={`/capsules/${encodeURIComponent(capturedResult.capsule.capsule_id)}`}
                      >
                        <Button size="sm" variant="secondary">
                          View Capsule Detail
                        </Button>
                      </Link>
                      <Link
                        href={`/verify?capsule=${encodeURIComponent(capturedResult.capsule.capsule_id)}`}
                      >
                        <Button size="sm" variant="ghost">
                          Verify / Publish
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </Card>
            )}
          </div>

          {/* Right column: Inspect Initial State & Event Sequence */}
          <div className="space-y-4 lg:col-span-5">
            <Card className="p-5">
              <h3 className="text-sm font-semibold text-[#F4F4F8]">
                Normalized Initial State & Event Sequence
              </h3>
              <p className="mt-1 text-xs text-[#8E8EA3]">
                Implemented adapter: <span className="font-mono">dsrn-game-adapter@0.1.0</span> (TypeScript / Node.js)
              </p>

              {status ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-[#A1A1B5]">Initial Player State</span>
                      <Badge tone="observed">Observed</Badge>
                    </div>
                    <pre className="overflow-x-auto rounded-lg border border-[#1E1E2D] bg-[#0B0B0F] p-3 font-mono text-[11px] text-[#D4D4E2]">
                      {JSON.stringify(
                        status.builtinScenario.initialState.authoritative,
                        null,
                        2,
                      )}
                    </pre>
                  </div>

                  <div>
                    <div className="mb-2 text-xs text-[#A1A1B5]">
                      Ordered Events ({status.builtinScenario.events.length})
                    </div>
                    <div className="space-y-1.5">
                      {status.builtinScenario.events.map((evt) => {
                        const isBugEvt =
                          injectDesyncBug &&
                          evt.payload.duplicateDeliveryOnClientB === true;
                        return (
                          <div
                            key={evt.event_id}
                            className={`rounded-lg border px-3 py-2 font-mono text-[11px] ${
                              isBugEvt
                                ? "border-[#EF4444]/40 bg-[#EF4444]/10 text-[#FECACA]"
                                : "border-[#1E1E2D] bg-[#0E0E15] text-[#C4C4D4]"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span>
                                #{evt.sequence} {evt.event_id} · {evt.type}
                              </span>
                              {isBugEvt && (
                                <Badge tone="error">dup on clientB</Badge>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-4 h-48 animate-pulse rounded-lg bg-[#161620]" />
              )}
            </Card>
          </div>
        </div>
      ) : (
        /* Import Tab */
        <div className="mt-6 space-y-5">
          <Card className="p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-semibold text-[#F4F4F8]">
                  Import Replay Capsule v1 JSON
                </h2>
                <p className="mt-0.5 text-xs text-[#8E8EA3]">
                  Schema validation and canonical SHA-256 hash verification run
                  before importing.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#2A2A3E] bg-[#161620] px-3 py-2 text-xs font-medium text-[#E2E2EE] hover:border-[#3E3E5C]">
                <Upload className="h-3.5 w-3.5" />
                Upload .capsule.json
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => void handleFileUpload(e)}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              rows={12}
              value={jsonInput}
              onChange={(e) => {
                setJsonInput(e.target.value);
                setImportReport(null);
              }}
              placeholder='Paste Replay Capsule v1 JSON here (format: "dsrn.replay-capsule")...'
              className="mt-4 w-full rounded-lg border border-[#232334] bg-[#0B0B0F] p-3.5 font-mono text-xs text-[#E2E2EE] placeholder:text-[#5A5A70] focus:border-[#8B5CF6] focus:outline-none"
            />

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <Button
                onClick={() => void handleValidateImport()}
                loading={verifyingImport}
                disabled={!jsonInput.trim()}
              >
                <FileJson className="h-4 w-4" />
                Validate Schema & Hash
              </Button>
              {capsules[0] && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setJsonInput(
                      JSON.stringify(capsules[0]!.capsule, null, 2),
                    )
                  }
                >
                  Paste Latest Session Capsule
                </Button>
              )}
            </div>
          </Card>

          {importError && (
            <ErrorBanner title="Import validation error" message={importError} />
          )}

          {importReport && (
            <Card
              className={`p-5 ${
                importReport.verification.valid
                  ? "border-[#10B981]/40 bg-[#10B981]/[0.06]"
                  : "border-[#EF4444]/40 bg-[#EF4444]/[0.07]"
              }`}
            >
              <div className="flex items-start gap-3">
                {importReport.verification.valid ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#EF4444]" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#F4F4F8]">
                    {importReport.verification.valid
                      ? "Schema & Canonical SHA-256 Manifest Hash Verified"
                      : "Capsule Validation Failed"}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge
                      tone={
                        importReport.verification.schemaValid
                          ? "success"
                          : "error"
                      }
                    >
                      Schema:{" "}
                      {importReport.verification.schemaValid
                        ? "Valid"
                        : "Invalid"}
                    </Badge>
                    <Badge
                      tone={
                        importReport.verification.hashMatches
                          ? "success"
                          : "error"
                      }
                    >
                      Hash:{" "}
                      {importReport.verification.hashMatches
                        ? "Matches"
                        : "Mismatch"}
                    </Badge>
                  </div>

                  {importReport.verification.computedHash && (
                    <div className="mt-3 font-mono text-xs text-[#C4C4D4]">
                      Recomputed:{" "}
                      {truncateHex(importReport.verification.computedHash, 18, 12)}
                    </div>
                  )}

                  {importReport.verification.errors.length > 0 && (
                    <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-[#FECACA]">
                      {importReport.verification.errors.map((e, i) => (
                        <li key={i}>{e}</li>
                      ))}
                    </ul>
                  )}

                  {importReport.verification.valid && (
                    <div className="mt-4">
                      <Button size="sm" onClick={handleSaveImported}>
                        Import into Workspace
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export default function NewCapsulePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-[#8E8EA3]">
          Loading capture wizard...
        </div>
      }
    >
      <NewCapsuleWizardInner />
    </Suspense>
  );
}
