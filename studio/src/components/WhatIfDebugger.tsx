"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  GitBranch,
  Play,
  RotateCcw,
  Sparkles,
  Wrench,
  XCircle,
} from "lucide-react";
import { Badge, Button, Card, ErrorBanner, truncateHex } from "@/components/ui";
import { DsrnMascot } from "@/components/DsrnMascot";
import type { AnyReplayResult } from "@/lib/studioTypes";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";
import type { GenericEventPayload } from "@dsrn/core/genericAdapter";
import type { JsonObject, NormalizedEvent } from "@dsrn/core/types";

interface WhatIfEventRow {
  uid: string;
  muted: boolean;
  event: NormalizedEvent;
}

interface WhatIfOutcome {
  replay: AnyReplayResult;
  capsule: ReplayCapsuleV1;
  capsuleIdBytes32: `0x${string}`;
}

function buildInitialRows(capsule: ReplayCapsuleV1): WhatIfEventRow[] {
  return capsule.events.map((e, idx) => ({
    uid: `${e.event_id}-${idx}`,
    muted: false,
    event: structuredClone(e) as NormalizedEvent,
  }));
}

export function WhatIfDebugger({
  capsule,
  replay,
  mode,
  onSaveAndLoadFix,
}: {
  capsule: ReplayCapsuleV1;
  replay: AnyReplayResult;
  mode: "xlayer-live" | "local-tap02";
  onSaveAndLoadFix: (outcome: WhatIfOutcome) => void;
}) {
  const isCustom = capsule.scenario.schema === "dsrn.custom-state.v1";
  const isLedger = capsule.scenario.schema === "dsrn.ledger-checkout.v1";
  const dupKey = isLedger
    ? "duplicateDeliveryOnNodeB"
    : "duplicateDeliveryOnClientB";

  const [initialValues, setInitialValues] = useState<Record<string, number>>(
    () => {
      if (!isCustom) return {};
      const raw = (capsule.initial_state as JsonObject)?.values as
        | Record<string, number>
        | undefined;
      return raw ? { ...raw } : {};
    },
  );
  const [rows, setRows] = useState<WhatIfEventRow[]>(() =>
    buildInitialRows(capsule),
  );
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<WhatIfOutcome | null>(null);
  const [savedFixId, setSavedFixId] = useState<string | null>(null);

  // Reset sandbox cleanly whenever the active capsule changes
  useEffect(() => {
    if (isCustom) {
      const raw = (capsule.initial_state as JsonObject)?.values as
        | Record<string, number>
        | undefined;
      setInitialValues(raw ? { ...raw } : {});
    } else {
      setInitialValues({});
    }
    setRows(buildInitialRows(capsule));
    setOutcome(null);
    setError(null);
    setSavedFixId(null);
  }, [capsule, isCustom]);

  const activeRows = useMemo(() => rows.filter((r) => !r.muted), [rows]);

  const moveRow = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= rows.length) return;
    setRows((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item!);
      return next;
    });
  };

  const toggleMute = (idx: number) => {
    setRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, muted: !r.muted } : r)),
    );
  };

  const applyDeduplicationPatch = () => {
    setRows((prev) =>
      prev.map((row) => {
        const nextPayload = structuredClone(row.event.payload);
        if (isCustom) {
          nextPayload.fault = "none";
          delete nextPayload.observed_values;
        } else {
          nextPayload[dupKey] = false;
        }
        return {
          ...row,
          muted: false,
          event: { ...row.event, payload: nextPayload },
        };
      }),
    );
    setOutcome(null);
  };

  const dropFirstDivergentEvent = () => {
    const firstSeq = replay.divergence.firstDivergentSequence;
    if (firstSeq === null) return;
    setRows((prev) =>
      prev.map((row) =>
        row.event.sequence === firstSeq ? { ...row, muted: true } : row,
      ),
    );
    setOutcome(null);
  };

  const resetAll = () => {
    if (isCustom) {
      const raw = (capsule.initial_state as JsonObject)?.values as
        | Record<string, number>
        | undefined;
      setInitialValues(raw ? { ...raw } : {});
    }
    setRows(buildInitialRows(capsule));
    setOutcome(null);
    setError(null);
    setSavedFixId(null);
  };

  const updateCustomMutationDelta = (
    rowIdx: number,
    mutIdx: number,
    delta: number,
  ) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIdx) return row;
        const payload = structuredClone(
          row.event.payload,
        ) as unknown as GenericEventPayload;
        if (payload.mutations && payload.mutations[mutIdx]) {
          payload.mutations[mutIdx]!.delta = Math.max(
            -2_147_483_647,
            Math.min(2_147_483_647, Math.trunc(delta || 0)),
          );
        }
        return {
          ...row,
          event: { ...row.event, payload: payload as unknown as JsonObject },
        };
      }),
    );
  };

  const updateCustomFault = (
    rowIdx: number,
    fault: "none" | "duplicate" | "drop",
  ) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIdx) return row;
        const payload = structuredClone(
          row.event.payload,
        ) as unknown as GenericEventPayload;
        payload.fault = fault;
        if (fault === "none") {
          delete payload.observed_values;
        }
        return {
          ...row,
          event: { ...row.event, payload: payload as unknown as JsonObject },
        };
      }),
    );
  };

  const clearCustomObserved = (rowIdx: number) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIdx) return row;
        const payload = structuredClone(
          row.event.payload,
        ) as unknown as GenericEventPayload;
        delete payload.observed_values;
        payload.fault = "none";
        return {
          ...row,
          event: { ...row.event, payload: payload as unknown as JsonObject },
        };
      }),
    );
  };

  const toggleBuiltinDup = (rowIdx: number) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIdx) return row;
        const payload = structuredClone(row.event.payload);
        payload[dupKey] = !Boolean(payload[dupKey]);
        return { ...row, event: { ...row.event, payload } };
      }),
    );
  };

  const updateBuiltinNumericField = (
    rowIdx: number,
    key: string,
    val: number,
  ) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIdx) return row;
        const payload = structuredClone(row.event.payload);
        payload[key] = Math.max(-255, Math.min(255, Math.trunc(val || 0)));
        return { ...row, event: { ...row.event, payload } };
      }),
    );
  };

  const runCounterfactual = async () => {
    if (activeRows.length === 0) {
      setError("Keep at least one active (unmuted) event to replay.");
      return;
    }
    setRunning(true);
    setError(null);
    setSavedFixId(null);
    try {
      const normalizedEvents = activeRows.map((r, i) => ({
        ...r.event,
        sequence: i + 1,
      }));

      const fixCapsuleId = `${capsule.capsule_id.replace(/-whatif-\d+$/, "")}-whatif-${Date.now().toString().slice(-4)}`;

      const body = isCustom
        ? {
            domain: "custom",
            mode,
            capsuleId: fixCapsuleId,
            parentCapsuleId: capsule.capsule_id,
            customScenario: {
              domain: capsule.scenario.domain,
              name: `${capsule.scenario.name || capsule.scenario.domain} (What-If Patch)`,
              description: `Counterfactual replay forked from ${capsule.capsule_id}.`,
              initialValues,
              events: normalizedEvents,
              assertionRules: capsule.scenario.assertion_rules ?? [],
            },
          }
        : {
            domain: isLedger ? "ledger-checkout" : "game-state",
            mode,
            capsuleId: fixCapsuleId,
            parentCapsuleId: capsule.capsule_id,
            customEvents: normalizedEvents,
          };

      const res = await fetch("/api/replay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        replay?: AnyReplayResult;
        capsule?: ReplayCapsuleV1;
        capsuleIdBytes32?: `0x${string}`;
      };
      if (
        !res.ok ||
        !data.ok ||
        !data.replay ||
        !data.capsule ||
        !data.capsuleIdBytes32
      ) {
        throw new Error(data.error || "Counterfactual replay failed");
      }

      setOutcome({
        replay: data.replay,
        capsule: data.capsule,
        capsuleIdBytes32: data.capsuleIdBytes32,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  const origDivergedSteps = replay.snapshots.filter((s) => s.diverged).length;
  const origFailedAssertions = replay.divergence.failedAssertions.length;
  const newDivergedSteps = outcome
    ? outcome.replay.snapshots.filter((s) => s.diverged).length
    : null;
  const newFailedAssertions = outcome
    ? outcome.replay.divergence.failedAssertions.length
    : null;
  const bugFixed =
    outcome !== null &&
    !outcome.replay.divergence.hasDivergence &&
    (replay.divergence.hasDivergence || origFailedAssertions > 0);

  return (
    <div className="space-y-6">
      {/* Header & Quick Hypothesis Bar */}
      <Card className="border-[#F2A900]/35 p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <DsrnMascot
              mood={
                running
                  ? "working"
                  : bugFixed
                    ? "happy"
                    : outcome
                      ? "discovering"
                      : "thinking"
              }
              size={54}
              className="hidden shrink-0 sm:inline-flex"
            />
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#FFBD45]">
                <Wrench className="h-3.5 w-3.5 text-[#F2A900]" />
                Interactive What-If Time-Travel Debugger
              </div>
              <h2 className="mt-1.5 text-base font-semibold text-[#F5F1E8]">
                Mutate, reorder, or patch events &amp; test your hypothesis live
                on X Layer TapeOut
              </h2>
              <p className="mt-1.5 text-xs leading-5 text-[#A5A195]">
                Edit initial values, tweak event deltas, mute a suspect webhook,
                or strip duplicate faults—then re-run against{" "}
                <code className="font-mono text-[#FFBD45]">
                  CPU[41] #{capsule.reference_model.circuit_id}
                </code>{" "}
                and mint a linked child fix capsule (
                <code className="font-mono text-[#F5F1E8]">
                  parent_capsule_id
                </code>
                ).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={applyDeduplicationPatch}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#25B47A]" />
              Patch Faults
            </Button>
            {replay.divergence.firstDivergentSequence !== null && (
              <Button
                size="sm"
                variant="secondary"
                onClick={dropFirstDivergentEvent}
              >
                <EyeOff className="h-3.5 w-3.5 text-[#E9A23B]" />
                Mute Step #{replay.divergence.firstDivergentSequence}
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={resetAll}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>
        </div>

        {/* Editable Initial State (Custom-State Capsules) */}
        {isCustom && Object.keys(initialValues).length > 0 && (
          <div className="mt-5 border-t border-[#24221C] pt-4">
            <div className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-[#8E897C]">
              Initial State Registers (32-bit · CPU[41] #16)
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
              {Object.entries(initialValues).map(([field, val]) => (
                <div
                  key={field}
                  className="rounded-lg border border-[#2A2720] bg-[#0A0A09] p-2.5"
                >
                  <label className="block truncate font-mono text-[10px] uppercase text-[#A5A195]">
                    {field}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={2147483647}
                    value={val}
                    onChange={(e) =>
                      setInitialValues((prev) => ({
                        ...prev,
                        [field]: Math.max(
                          0,
                          Math.min(
                            2_147_483_647,
                            Math.trunc(Number(e.target.value) || 0),
                          ),
                        ),
                      }))
                    }
                    className="mt-1 h-8 w-full rounded border border-[#302D25] bg-[#12120F] px-2 font-mono text-xs text-[#F5F1E8] focus:border-[#F2A900] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Editable Event Sequence */}
        <div className="mt-5 border-t border-[#24221C] pt-4">
          <div className="mb-2.5 flex items-center justify-between font-mono text-[11px] text-[#8E897C]">
            <span className="uppercase tracking-wider">
              Counterfactual Event Timeline ({activeRows.length}/{rows.length}{" "}
              active)
            </span>
            <span>Reorder · Mute · Patch Values</span>
          </div>

          <div className="space-y-3">
            {rows.map((row, idx) => {
              const isFirstDiv =
                row.event.sequence === replay.divergence.firstDivergentSequence;
              const customPayload = isCustom
                ? (row.event.payload as unknown as GenericEventPayload)
                : null;
              const hasCustomObs =
                Boolean(customPayload?.observed_values) &&
                Object.keys(customPayload?.observed_values ?? {}).length > 0;
              const hasBuiltinDup = !isCustom && Boolean(row.event.payload[dupKey]);

              const numericBuiltinEntries = !isCustom
                ? Object.entries(row.event.payload).filter(
                    ([k, v]) => typeof v === "number" && k !== dupKey,
                  )
                : [];

              return (
                <div
                  key={row.uid}
                  className={`rounded-xl border p-4 transition-colors ${
                    row.muted
                      ? "border-[#24221C] bg-[#0B0B0A]/60 opacity-50"
                      : isFirstDiv
                        ? "border-[#E65B48]/45 bg-[#E65B48]/[0.07]"
                        : "border-[#2A2720] bg-[#0A0A09]"
                  }`}
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                        <span className="text-[#8E897C]">
                          #{row.event.sequence}
                        </span>
                        <span className="font-semibold text-[#F5F1E8]">
                          {row.event.event_id}
                        </span>
                        <span className="text-[#FFBD45]">{row.event.type}</span>
                        {isFirstDiv && (
                          <Badge tone="error">Original 1st Drift</Badge>
                        )}
                        {row.muted && <Badge tone="neutral">Muted</Badge>}
                      </div>

                      {/* Custom mutations editor */}
                      {isCustom && customPayload && (
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          {(customPayload.mutations ?? []).map((m, mIdx) => (
                            <label
                              key={`${m.field}-${mIdx}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#302D25] bg-[#12120F] px-2 py-1 text-[#C8C3B8]"
                            >
                              <span>{m.field} Δ</span>
                              <input
                                type="number"
                                min={-2147483647}
                                max={2147483647}
                                value={m.delta}
                                onChange={(e) =>
                                  updateCustomMutationDelta(
                                    idx,
                                    mIdx,
                                    Number(e.target.value),
                                  )
                                }
                                className="h-6 w-16 rounded border border-[#302D25] bg-[#0A0A09] px-1.5 text-right text-[#FFBD45] focus:border-[#F2A900] focus:outline-none"
                              />
                            </label>
                          ))}

                          <select
                            aria-label={`Fault mode for ${row.event.event_id}`}
                            value={customPayload.fault ?? "none"}
                            onChange={(e) =>
                              updateCustomFault(
                                idx,
                                e.target.value as "none" | "duplicate" | "drop",
                              )
                            }
                            className="h-8 rounded-lg border border-[#302D25] bg-[#12120F] px-2 text-[11px] text-[#F5F1E8]"
                          >
                            <option value="none">fault: none</option>
                            <option value="duplicate">fault: duplicate</option>
                            <option value="drop">fault: drop</option>
                          </select>

                          {hasCustomObs && (
                            <button
                              type="button"
                              onClick={() => clearCustomObserved(idx)}
                              className="rounded-lg border border-[#E65B48]/45 bg-[#E65B48]/12 px-2 py-1 text-[11px] text-[#FCA5A5] hover:border-[#25B47A] hover:text-[#6EE7B7] cursor-pointer"
                            >
                              Observed override:{" "}
                              {JSON.stringify(customPayload.observed_values)} ×
                              Clear
                            </button>
                          )}
                        </div>
                      )}

                      {/* Built-in Game / Ledger payload editor */}
                      {!isCustom && (
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          {numericBuiltinEntries.map(([k, v]) => (
                            <label
                              key={k}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#302D25] bg-[#12120F] px-2 py-1 text-[#C8C3B8]"
                            >
                              <span>{k}</span>
                              <input
                                type="number"
                                min={-255}
                                max={255}
                                value={Number(v)}
                                onChange={(e) =>
                                  updateBuiltinNumericField(
                                    idx,
                                    k,
                                    Number(e.target.value),
                                  )
                                }
                                className="h-6 w-16 rounded border border-[#302D25] bg-[#0A0A09] px-1.5 text-right text-[#FFBD45] focus:border-[#F2A900] focus:outline-none"
                              />
                            </label>
                          ))}

                          <button
                            type="button"
                            onClick={() => toggleBuiltinDup(idx)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                              hasBuiltinDup
                                ? "border-[#E65B48]/60 bg-[#E65B48]/18 text-[#FCA5A5]"
                                : "border-[#302D25] bg-[#12120F] text-[#A5A195] hover:border-[#F2A900] hover:text-white"
                            }`}
                          >
                            {hasBuiltinDup
                              ? "Duplicate Bug: ON"
                              : "Duplicate Bug: OFF"}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Row Controls */}
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleMute(idx)}
                        title={row.muted ? "Include event" : "Mute / drop event"}
                        className="inline-flex items-center gap-1 rounded-md border border-[#302D25] bg-[#12120F] px-2 py-1 font-mono text-[11px] text-[#A5A195] hover:border-[#F2A900] hover:text-white cursor-pointer"
                      >
                        {row.muted ? (
                          <>
                            <Eye className="h-3 w-3" />
                            Restore
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" />
                            Mute
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveRow(idx, -1)}
                        aria-label="Move event up"
                        className="rounded border border-[#302D25] p-1 text-[#A5A195] hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === rows.length - 1}
                        onClick={() => moveRow(idx, 1)}
                        aria-label="Move event down"
                        className="rounded border border-[#302D25] p-1 text-[#A5A195] hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs text-[#8E897C]">
              Forks from parent:{" "}
              <span className="text-[#D4CFC4]">{capsule.capsule_id}</span>
            </span>
            <Button onClick={() => void runCounterfactual()} loading={running}>
              <Play className="h-4 w-4" />
              Run What-If Live on X Layer ({mode})
            </Button>
          </div>
        </div>
      </Card>

      {error && <ErrorBanner title="What-If Replay Error" message={error} />}

      {/* Before vs What-If Comparison Outcome */}
      {outcome && (
        <Card
          className={`p-5 ${
            bugFixed
              ? "border-[#25B47A]/50 bg-[#25B47A]/[0.05]"
              : outcome.replay.divergence.hasDivergence
                ? "border-[#E65B48]/45 bg-[#E65B48]/[0.05]"
                : "border-[#F2A900]/45"
          }`}
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {bugFixed ? (
                  <Badge tone="success">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Hypothesis Confirmed · Divergence Eliminated
                  </Badge>
                ) : outcome.replay.divergence.hasDivergence ? (
                  <Badge tone="error">
                    <XCircle className="h-3.5 w-3.5" />
                    Still Diverging @ Step #
                    {outcome.replay.divergence.firstDivergentSequence}
                  </Badge>
                ) : (
                  <Badge tone="success">Clean Match (0 Divergences)</Badge>
                )}
                <span className="font-mono text-xs text-[#A5A195]">
                  Block #{outcome.replay.referenceModel.block_number} · SHA-256{" "}
                  {truncateHex(outcome.capsule.integrity.manifest_hash, 10, 6)}
                </span>
              </div>
              <p className="text-sm text-[#D4CFC4]">
                {outcome.replay.divergence.explanation}
              </p>
            </div>

            <Button
              onClick={() => {
                onSaveAndLoadFix(outcome);
                setSavedFixId(outcome.capsule.capsule_id);
              }}
            >
              <GitBranch className="h-4 w-4" />
              {savedFixId
                ? "Saved & Loaded!"
                : "Save & Open Linked Fix Capsule"}
            </Button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#2A2720] bg-[#0A0A09] p-3.5 font-mono text-xs">
              <div className="text-[10px] uppercase text-[#8E897C]">
                Divergent Steps
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-base font-bold">
                <span className="text-[#FCA5A5]">{origDivergedSteps}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#787366]" />
                <span
                  className={
                    newDivergedSteps === 0 ? "text-[#25B47A]" : "text-[#E65B48]"
                  }
                >
                  {newDivergedSteps}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#2A2720] bg-[#0A0A09] p-3.5 font-mono text-xs">
              <div className="text-[10px] uppercase text-[#8E897C]">
                Failed Assertions
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-base font-bold">
                <span
                  className={
                    origFailedAssertions > 0
                      ? "text-[#FCA5A5]"
                      : "text-[#A5A195]"
                  }
                >
                  {origFailedAssertions}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#787366]" />
                <span
                  className={
                    newFailedAssertions === 0
                      ? "text-[#25B47A]"
                      : "text-[#E65B48]"
                  }
                >
                  {newFailedAssertions}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#2A2720] bg-[#0A0A09] p-3.5 font-mono text-xs">
              <div className="text-[10px] uppercase text-[#8E897C]">
                Lineage Link
              </div>
              <div className="mt-1.5 truncate text-xs text-[#FFBD45]">
                parent → {truncateHex(capsule.capsule_id, 18, 6)}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-[#A5A195]">
                child → {truncateHex(outcome.capsule.capsule_id, 18, 6)}
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
