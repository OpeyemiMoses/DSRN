"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  FileJson,
  Play,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  ErrorBanner,
  Tabs,
  truncateHex,
} from "@/components/ui";
import { DsrnMascot } from "@/components/DsrnMascot";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import { TeamShareBar } from "@/components/TeamShareBar";
import { parseRawAppLogTrace } from "@/lib/logParser";
import { useStudio } from "@/lib/store";
import type { AnyReplayResult } from "@/lib/studioTypes";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";
import {
  UNIVERSAL_SCENARIO_PRESETS,
  type GenericEventPayload,
} from "@dsrn/core/genericAdapter";
import type { NormalizedEvent } from "@dsrn/core/types";
import type { AssertionOperator, StateAssertionRule } from "@dsrn/core/assertions";

type WizardTab = "custom" | "trace" | "demos" | "import";

interface AssertionDraft {
  field: string;
  op: AssertionOperator;
  value: number;
  description: string;
}

interface FieldDraft {
  name: string;
  initial: number;
}

interface EventDraft {
  event_id: string;
  type: string;
  field: string;
  delta: number;
  fault: "none" | "duplicate" | "drop";
  overrideField: string;
  overrideValue: string;
}

function presetToDrafts(presetId: string): {
  domain: string;
  name: string;
  description: string;
  fields: FieldDraft[];
  events: EventDraft[];
} {
  const found =
    UNIVERSAL_SCENARIO_PRESETS.find((p) => p.id === presetId) ??
    UNIVERSAL_SCENARIO_PRESETS[0]!;
  const fields: FieldDraft[] = Object.entries(found.initialState.values).map(
    ([name, initial]) => ({ name, initial }),
  );
  const events: EventDraft[] = found.events.map((e) => {
    const firstMut = e.payload.mutations[0] ?? {
      field: fields[0]?.name ?? "counter",
      delta: 0,
    };
    const ovEntries = e.payload.observed_values
      ? Object.entries(e.payload.observed_values)
      : [];
    return {
      event_id: e.event_id,
      type: e.type,
      field: firstMut.field,
      delta: firstMut.delta,
      fault: e.payload.fault ?? "none",
      overrideField: ovEntries[0]?.[0] ?? "",
      overrideValue:
        ovEntries[0]?.[1] !== undefined ? String(ovEntries[0][1]) : "",
    };
  });
  return {
    domain: found.domain,
    name: found.name,
    description: found.description,
    fields,
    events,
  };
}

function createBlankDraft(): {
  domain: string;
  name: string;
  description: string;
  fields: FieldDraft[];
  events: EventDraft[];
} {
  return {
    domain: "",
    name: "",
    description: "",
    fields: [{ name: "", initial: 0 }],
    events: [
      {
        event_id: "",
        type: "",
        field: "",
        delta: 0,
        fault: "none",
        overrideField: "",
        overrideValue: "",
      },
    ],
  };
}

function NewCapsuleWizardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const presetParam = searchParams.get("preset");

  const initialTab: WizardTab =
    tabParam === "import"
      ? "import"
      : tabParam === "trace"
        ? "trace"
        : tabParam === "demos"
          ? "demos"
          : "custom";

  const { capsules, saveCapsule } = useStudio();
  const [tab, setTab] = useState<WizardTab>(initialTab);

  // Universal Custom Scenario Builder — always starts blank unless a preset is explicitly requested
  const initDraft = presetParam
    ? presetToDrafts(presetParam)
    : createBlankDraft();
  const [customDomain, setCustomDomain] = useState(initDraft.domain);
  const [customName, setCustomName] = useState(initDraft.name);
  const [customDesc, setCustomDesc] = useState(initDraft.description);
  const [fields, setFields] = useState<FieldDraft[]>(initDraft.fields);
  const [events, setEvents] = useState<EventDraft[]>(initDraft.events);
  const [assertionDrafts, setAssertionDrafts] = useState<AssertionDraft[]>([]);

  // Shared capture options
  const [mode, setMode] = useState<"xlayer-live" | "local-tap02">(
    "xlayer-live",
  );
  const [customId, setCustomId] = useState("");
  const [parentId, setParentId] = useState("");

  // Built-in demo tab options
  const [demoDomain, setDemoDomain] = useState<
    "withdrawal" | "game-state" | "ledger-checkout"
  >("withdrawal");
  const [injectDesyncBug, setInjectDesyncBug] = useState(true);

  const [running, setRunning] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [capturedResult, setCapturedResult] = useState<{
    capsule: ReplayCapsuleV1;
    capsuleIdBytes32: `0x${string}`;
  } | null>(null);

  // Import state
  const [jsonInput, setJsonInput] = useState("");
  const [rawLogInput, setRawLogInput] = useState("");
  const [traceError, setTraceError] = useState<string | null>(null);
  const [traceRunning, setTraceRunning] = useState(false);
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

  useEffect(() => {
    if (!presetParam) return;
    const p = presetToDrafts(presetParam);
    setCustomDomain(p.domain);
    setCustomName(p.name);
    setCustomDesc(p.description);
    setFields(p.fields);
    setEvents(p.events);
  }, [presetParam]);

  const loadBlank = () => {
    const blank = createBlankDraft();
    setCustomDomain(blank.domain);
    setCustomName(blank.name);
    setCustomDesc(blank.description);
    setFields(blank.fields);
    setEvents(blank.events);
    setAssertionDrafts([]);
    setCapturedResult(null);
    setCaptureError(null);
  };

  const handleRunCustomCapture = async () => {
    setRunning(true);
    setCaptureError(null);
    setCapturedResult(null);
    try {
      const initialValues: Record<string, number> = {};
      for (const f of fields) {
        const key = f.name.trim();
        if (key) initialValues[key] = f.initial;
      }

      const validFieldNames = Object.keys(initialValues);
      if (validFieldNames.length === 0) {
        throw new Error(
          "Define at least one named state field (for example: balance, tokens, or stock) before running.",
        );
      }

      const normalizedEvents: NormalizedEvent<GenericEventPayload>[] =
        events.map((e, i) => {
          const targetField = e.field.trim() || validFieldNames[0]!;
          const observed_values: Record<string, number> = {};
          if (e.overrideField.trim() && e.overrideValue.trim() !== "") {
            observed_values[e.overrideField.trim()] = Number(e.overrideValue);
          }
          return {
            sequence: i + 1,
            event_id: e.event_id.trim() || `step-${i + 1}`,
            type: e.type.trim() || "state.updated",
            payload: {
              mutations: [{ field: targetField, delta: Number(e.delta) || 0 }],
              fault: e.fault,
              ...(Object.keys(observed_values).length > 0
                ? { observed_values }
                : {}),
            },
            provenance: "observed",
          };
        });

      const assertionRules: StateAssertionRule[] = assertionDrafts
        .filter((a) => a.field.trim() !== "")
        .map((a, idx) => ({
          id: `invariant-${idx + 1}`,
          field: a.field.trim(),
          op: a.op,
          value: Number(a.value) || 0,
          description:
            a.description.trim() ||
            `${a.field.trim()} ${a.op} ${Number(a.value) || 0}`,
        }));

      const res = await fetch("/api/replay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          domain: "custom",
          mode,
          capsuleId: customId.trim() || undefined,
          parentCapsuleId: parentId.trim() || null,
          customScenario: {
            domain: customDomain,
            name: customName,
            description: customDesc,
            initialValues,
            events: normalizedEvents,
            assertionRules,
          },
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        replay?: AnyReplayResult;
        capsule?: ReplayCapsuleV1;
        capsuleIdBytes32?: `0x${string}`;
      };
      if (!res.ok || !data.ok || !data.capsule || !data.capsuleIdBytes32) {
        throw new Error(data.error || "Failed to capture custom scenario");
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

  const handleRunBuiltinDemo = async () => {
    setRunning(true);
    setCaptureError(null);
    setCapturedResult(null);
    try {
      const res = await fetch("/api/replay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          domain: demoDomain,
          injectDesyncBug,
          mode,
          capsuleId: customId.trim() || undefined,
          parentCapsuleId: parentId.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        replay?: AnyReplayResult;
        capsule?: ReplayCapsuleV1;
        capsuleIdBytes32?: `0x${string}`;
      };
      if (!res.ok || !data.ok || !data.capsule || !data.capsuleIdBytes32) {
        throw new Error(data.error || "Failed to capture built-in demo");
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

  const handleRunRawTrace = async () => {
    setTraceRunning(true);
    setTraceError(null);
    setCapturedResult(null);
    try {
      const parsed = parseRawAppLogTrace(rawLogInput);
      const res = await fetch("/api/replay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          domain: "custom",
          mode,
          capsuleId: customId.trim() || undefined,
          parentCapsuleId: parentId.trim() || null,
          customScenario: parsed,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        replay?: AnyReplayResult;
        capsule?: ReplayCapsuleV1;
        capsuleIdBytes32?: `0x${string}`;
      };
      if (!res.ok || !data.ok || !data.capsule || !data.capsuleIdBytes32) {
        throw new Error(data.error || "Failed to execute trace on X Layer");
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
      setTraceError(err instanceof Error ? err.message : String(err));
    } finally {
      setTraceRunning(false);
    }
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
    if (
      !importReport?.verification.valid ||
      !importReport.capsule ||
      !importReport.capsuleIdBytes32
    ) {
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

  const fieldNames = fields.map((f) => f.name).filter(Boolean);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
      <Breadcrumbs
        items={[
          { label: "Studio", href: "/studio" },
          { label: "Capsules", href: "/capsules" },
          { label: "Create / Import" },
        ]}
      />

      <div className="flex items-center justify-between gap-6 border-b border-[#2A2720] pb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F1E8] sm:text-3xl">
            Create or Import a Replay Capsule
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-6 text-[#A5A195]">
            Build a custom scenario for any application domain, paste raw JSON
            or NDJSON app logs, run a built-in reference scenario, or import an
            existing <span className="font-mono text-[#D4CFC4]">.rcap</span> or{" "}
            <span className="font-mono text-[#D4CFC4]">.capsule.json</span> file.
          </p>
        </div>
        <DsrnMascot
          mood={
            running || traceRunning || verifyingImport
              ? "working"
              : captureError || traceError || importError
                ? "concerned"
                : capturedResult
                  ? "happy"
                  : tab === "trace" || tab === "import"
                    ? "searching"
                    : "thinking"
          }
          size={68}
          className="hidden shrink-0 sm:inline-flex"
        />
      </div>

      <Tabs<WizardTab>
        className="mt-8"
        value={tab}
        onChange={setTab}
        items={[
          { id: "custom", label: "Custom Scenario Builder" },
          { id: "trace", label: "Paste App Log / JSON Trace" },
          { id: "demos", label: "Reference Scenarios" },
          { id: "import", label: "Import .rcap / JSON" },
        ]}
      />

      {/* TAB 1: UNIVERSAL CUSTOM SCENARIO BUILDER */}
      {tab === "custom" && (
        <div className="mt-8 space-y-8">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left: Domain Metadata + Arbitrary Initial State Fields */}
            <div className="space-y-6 lg:col-span-5">
              <Card className="p-6 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#F5F1E8]">
                    1. Your App &amp; Initial State
                  </h2>
                  <button
                    type="button"
                    onClick={loadBlank}
                    className="font-mono text-xs text-[#8A98A6] transition-colors hover:text-[#FFBD45] cursor-pointer"
                  >
                    Reset Form
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-[#A5A195]">
                      Domain Tag
                    </label>
                    <input
                      type="text"
                      value={customDomain}
                      onChange={(e) => setCustomDomain(e.target.value)}
                      placeholder="e.g. payments-api"
                      className="mt-1 h-9 w-full rounded-lg border border-[#302D25] bg-[#0A0A09] px-3 font-mono text-xs text-[#F5F1E8] placeholder:text-[#5A5A70] focus:border-[#F2A900] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A5A195]">
                      Scenario Title
                    </label>
                    <input
                      type="text"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g. Checkout Balance Drift"
                      className="mt-1 h-9 w-full rounded-lg border border-[#302D25] bg-[#0A0A09] px-3 text-xs text-[#F5F1E8] placeholder:text-[#5A5A70] focus:border-[#F2A900] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-medium text-[#C4C4D4]">
                      State Fields (32-bit · CPU[41] #16)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFields((prev) => [
                          ...prev,
                          { name: "", initial: 0 },
                        ])
                      }
                      className="inline-flex items-center gap-1 text-xs text-[#FFBD45] hover:text-white cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Field
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {fields.map((f, idx) => (
                      <div key={idx} className="flex items-center gap-2.5">
                        <input
                          type="text"
                          value={f.name}
                          onChange={(e) =>
                            setFields((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, name: e.target.value }
                                  : item,
                              ),
                            )
                          }
                          placeholder="field name"
                          className="h-9 flex-1 rounded-lg border border-[#302D25] bg-[#0A0A09] px-3 font-mono text-xs text-[#F5F1E8]"
                        />
                        <input
                          type="number"
                          min={0}
                          max={2147483647}
                          value={f.initial}
                          onChange={(e) =>
                            setFields((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      initial: Math.max(
                                        0,
                                        Math.min(
                                          2_147_483_647,
                                          Number(e.target.value) || 0,
                                        ),
                                      ),
                                    }
                                  : item,
                              ),
                            )
                          }
                          className="h-9 w-28 rounded-lg border border-[#302D25] bg-[#0A0A09] px-3 font-mono text-xs text-[#F5F1E8]"
                        />
                        <button
                          type="button"
                          disabled={fields.length <= 1}
                          onClick={() =>
                            setFields((prev) =>
                              prev.filter((_, i) => i !== idx),
                            )
                          }
                          aria-label="Remove field"
                          className="p-1.5 text-[#A5A195] hover:text-[#E65B48] disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Execution Mode & Optional Lineage */}
                <div className="border-t border-[#2A2720] pt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMode("xlayer-live")}
                      className={`rounded-lg border p-2.5 text-left text-xs cursor-pointer ${
                        mode === "xlayer-live"
                          ? "border-[#F2A900] bg-[#F2A900]/12 text-[#F5F1E8]"
                          : "border-[#302D25] bg-[#0A0A09] text-[#A5A195]"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-medium">
                        <XLayerMark size={12} />
                        Live X Layer (196)
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("local-tap02")}
                      className={`rounded-lg border p-2.5 text-left text-xs cursor-pointer ${
                        mode === "local-tap02"
                          ? "border-[#F2A900] bg-[#F2A900]/12 text-[#F5F1E8]"
                          : "border-[#302D25] bg-[#0A0A09] text-[#A5A195]"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-medium">
                        <TapeOutMark size={13} />
                        Fast Local Check
                      </div>
                    </button>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={customId}
                      onChange={(e) => setCustomId(e.target.value)}
                      placeholder="Capsule ID (auto UUID)"
                      className="h-8 rounded-lg border border-[#302D25] bg-[#0A0A09] px-2.5 font-mono text-xs text-[#F5F1E8] placeholder:text-[#787366]"
                    />
                    <select
                      value={parentId}
                      onChange={(e) => setParentId(e.target.value)}
                      className="h-8 rounded-lg border border-[#302D25] bg-[#0A0A09] px-2.5 font-mono text-xs text-[#F5F1E8]"
                    >
                      <option value="">Root Capsule (no parent)</option>
                      {capsules.map((c) => (
                        <option
                          key={c.capsule.capsule_id}
                          value={c.capsule.capsule_id}
                        >
                          Parent: {c.capsule.capsule_id}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </Card>
            </div>

            {/* Right: Custom Events & Observed App Outputs */}
            <div className="space-y-6 lg:col-span-7">
              <Card className="p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-semibold text-[#F5F1E8]">
                      2. Ordered Events &amp; Observed App Behavior
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-[#A5A195]">
                      Define what each event should change, and optionally enter
                      what your app actually produced (or inject a dropped /
                      duplicate event).
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setEvents((prev) => [
                        ...prev,
                        {
                          event_id: "",
                          type: "",
                          field: fieldNames[0] ?? "",
                          delta: 0,
                          fault: "none",
                          overrideField: "",
                          overrideValue: "",
                        },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Event
                  </Button>
                </div>

                <div className="mt-5 space-y-4">
                  {events.map((evt, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#2A2720] bg-[#0A0A09] p-4 space-y-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-mono text-xs">
                          <span className="text-[#F2A900]">#{idx + 1}</span>
                          <input
                            type="text"
                            value={evt.event_id}
                            onChange={(e) =>
                              setEvents((prev) =>
                                prev.map((it, i) =>
                                  i === idx
                                    ? { ...it, event_id: e.target.value }
                                    : it,
                                ),
                              )
                            }
                            placeholder={`step-${idx + 1}`}
                            className="h-7 w-24 rounded border border-[#302D25] bg-[#12120F] px-2 text-xs text-[#F5F1E8] placeholder:text-[#5A5A70]"
                          />
                          <input
                            type="text"
                            value={evt.type}
                            onChange={(e) =>
                              setEvents((prev) =>
                                prev.map((it, i) =>
                                  i === idx
                                    ? { ...it, type: e.target.value }
                                    : it,
                                ),
                              )
                            }
                            placeholder="e.g. balance.updated"
                            className="h-7 w-44 rounded border border-[#302D25] bg-[#12120F] px-2 text-xs text-[#FFBD45] placeholder:text-[#5A5A70]"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={events.length <= 1}
                          onClick={() =>
                            setEvents((prev) =>
                              prev.filter((_, i) => i !== idx),
                            )
                          }
                          aria-label="Delete event"
                          className="text-[#A5A195] hover:text-[#E65B48] disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="grid gap-2 font-mono text-xs sm:grid-cols-4">
                        <div>
                          <label className="block text-[10px] text-[#787366]">
                            TARGET FIELD
                          </label>
                          <select
                            value={evt.field}
                            onChange={(e) =>
                              setEvents((prev) =>
                                prev.map((it, i) =>
                                  i === idx
                                    ? { ...it, field: e.target.value }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 h-8 w-full rounded border border-[#302D25] bg-[#12120F] px-2 text-xs text-[#F5F1E8]"
                          >
                            {fieldNames.length === 0 ? (
                              <option value="">Add a field first...</option>
                            ) : (
                              <>
                                {!evt.field && (
                                  <option value="">Select field...</option>
                                )}
                                {fieldNames.map((fn) => (
                                  <option key={fn} value={fn}>
                                    {fn}
                                  </option>
                                ))}
                              </>
                            )}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#787366]">
                            EXPECTED DELTA
                          </label>
                          <input
                            type="number"
                            min={-2147483647}
                            max={2147483647}
                            value={evt.delta}
                            onChange={(e) =>
                              setEvents((prev) =>
                                prev.map((it, i) =>
                                  i === idx
                                    ? {
                                        ...it,
                                        delta: Number(e.target.value) || 0,
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 h-8 w-full rounded border border-[#302D25] bg-[#12120F] px-2 text-xs text-[#6EE7B7]"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#787366]">
                            OBSERVED FAULT
                          </label>
                          <select
                            value={evt.fault}
                            onChange={(e) =>
                              setEvents((prev) =>
                                prev.map((it, i) =>
                                  i === idx
                                    ? {
                                        ...it,
                                        fault: e.target.value as
                                          | "none"
                                          | "duplicate"
                                          | "drop",
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 h-8 w-full rounded border border-[#302D25] bg-[#12120F] px-2 text-xs text-[#F5F1E8]"
                          >
                            <option value="none">None (normal)</option>
                            <option value="drop">Dropped event</option>
                            <option value="duplicate">Duplicate event</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#787366]">
                            APP OBSERVED VAL (OPT)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={2147483647}
                            value={evt.overrideValue}
                            placeholder="matches rule"
                            onChange={(e) =>
                              setEvents((prev) =>
                                prev.map((it, i) =>
                                  i === idx
                                    ? {
                                        ...it,
                                        overrideField: evt.field,
                                        overrideValue: e.target.value,
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 h-8 w-full rounded border border-[#302D25] bg-[#12120F] px-2 text-xs text-[#FCA5A5] placeholder:text-[#52526B]"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Optional State Invariants / Assertions */}
                <div className="mt-5 border-t border-[#2A2720] pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[#E2E2EE]">
                        3. State Assertions / Invariants (Optional)
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#A5A195]">
                        Enforce rules after every step (e.g.{" "}
                        <span className="font-mono text-[#FFBD45]">
                          tokens &gt;= 0
                        </span>{" "}
                        or{" "}
                        <span className="font-mono text-[#FFBD45]">
                          tempC &lt;= 75
                        </span>
                        ). Saved inside the Replay Capsule for regression reuse.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAssertionDrafts((prev) => [
                          ...prev,
                          {
                            field: fieldNames[0] ?? "",
                            op: "gte",
                            value: 0,
                            description: "",
                          },
                        ])
                      }
                      className="inline-flex shrink-0 items-center gap-1 text-xs text-[#FFBD45] hover:text-white cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Assertion
                    </button>
                  </div>

                  {assertionDrafts.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {assertionDrafts.map((a, idx) => (
                        <div
                          key={idx}
                          className="grid items-center gap-2 rounded-lg border border-[#2A2720] bg-[#0A0A09] p-2.5 font-mono text-xs sm:grid-cols-12"
                        >
                          <select
                            value={a.field}
                            onChange={(e) =>
                              setAssertionDrafts((prev) =>
                                prev.map((it, i) =>
                                  i === idx
                                    ? { ...it, field: e.target.value }
                                    : it,
                                ),
                              )
                            }
                            className="h-8 rounded border border-[#302D25] bg-[#12120F] px-2 text-xs text-[#F5F1E8] sm:col-span-3"
                          >
                            {fieldNames.length === 0 ? (
                              <option value="">Add a field...</option>
                            ) : (
                              <>
                                {!a.field && (
                                  <option value="">Select field...</option>
                                )}
                                {fieldNames.map((fn) => (
                                  <option key={fn} value={fn}>
                                    {fn}
                                  </option>
                                ))}
                              </>
                            )}
                          </select>

                          <select
                            value={a.op}
                            onChange={(e) =>
                              setAssertionDrafts((prev) =>
                                prev.map((it, i) =>
                                  i === idx
                                    ? {
                                        ...it,
                                        op: e.target.value as AssertionOperator,
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="h-8 rounded border border-[#302D25] bg-[#12120F] px-2 text-xs text-[#FFBD45] sm:col-span-2"
                          >
                            <option value="gte">&gt;=</option>
                            <option value="lte">&lt;=</option>
                            <option value="eq">==</option>
                            <option value="neq">!=</option>
                            <option value="gt">&gt;</option>
                            <option value="lt">&lt;</option>
                          </select>

                          <input
                            type="number"
                            min={0}
                            max={2147483647}
                            value={a.value}
                            onChange={(e) =>
                              setAssertionDrafts((prev) =>
                                prev.map((it, i) =>
                                  i === idx
                                    ? {
                                        ...it,
                                        value: Number(e.target.value) || 0,
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="h-8 rounded border border-[#302D25] bg-[#12120F] px-2 text-xs text-[#F5F1E8] sm:col-span-2"
                          />

                          <input
                            type="text"
                            value={a.description}
                            onChange={(e) =>
                              setAssertionDrafts((prev) =>
                                prev.map((it, i) =>
                                  i === idx
                                    ? { ...it, description: e.target.value }
                                    : it,
                                ),
                              )
                            }
                            placeholder="Description (optional)"
                            className="h-8 rounded border border-[#302D25] bg-[#12120F] px-2 font-sans text-xs text-[#D4D4E2] placeholder:text-[#5A5A70] sm:col-span-4"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              setAssertionDrafts((prev) =>
                                prev.filter((_, i) => i !== idx),
                              )
                            }
                            aria-label="Remove assertion"
                            className="justify-self-end p-1 text-[#A5A195] hover:text-[#E65B48] cursor-pointer sm:col-span-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5">
                  <Button
                    onClick={() => void handleRunCustomCapture()}
                    loading={running}
                  >
                    <Play className="h-4 w-4" />
                    Capture &amp; Verify Custom Scenario on X Layer
                  </Button>
                </div>
              </Card>
            </div>
          </div>

          {captureError && (
            <ErrorBanner title="Capture failed" message={captureError} />
          )}

          {capturedResult && (
            <Card className="border-[#25B47A]/40 bg-[#25B47A]/[0.06] p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#25B47A]" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#A7F3D0]">
                    Custom Replay Capsule v1 Created &amp; Saved
                  </div>
                  <div className="mt-2 space-y-1 font-mono text-xs text-[#D4D4E2]">
                    <div>ID: {capturedResult.capsule.capsule_id}</div>
                    <div className="break-all">
                      SHA-256: {capturedResult.capsule.integrity.manifest_hash}
                    </div>
                    <div>
                      Outcome:{" "}
                      {capturedResult.capsule.divergence_summary.has_divergence
                        ? `First divergence at #${capturedResult.capsule.divergence_summary.first_divergent_sequence} (${capturedResult.capsule.divergence_summary.first_divergent_event_id})`
                        : "Zero divergence"}
                    </div>
                  </div>
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/replay?capsule=${encodeURIComponent(capturedResult.capsule.capsule_id)}`}
                      >
                        <Button size="sm">Open in Replay Studio</Button>
                      </Link>
                    </div>
                    <TeamShareBar capsule={capturedResult.capsule} />
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: PASTE RAW APP LOG / JSON TRACE */}
      {tab === "trace" && (
        <div className="mt-8 space-y-6">
          <Card className="p-6 space-y-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-semibold text-[#F5F1E8]">
                  Paste Structured App Logs or JSON Event Trace
                </h2>
                <p className="mt-1 text-xs leading-5 text-[#A5A195]">
                  Paste a JSON object (initialState, events, optional
                  assertions), an array of log entries, or newline-delimited
                  NDJSON straight from your app. Sensitive PII/secret keys are
                  auto-redacted, transitions run on X Layer TapeOut CPU[41] #16,
                  and a shareable Replay Capsule is generated.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <select
                  aria-label="Execution mode for pasted trace"
                  value={mode}
                  onChange={(e) =>
                    setMode(e.target.value as "xlayer-live" | "local-tap02")
                  }
                  className="h-8 rounded-lg border border-[#302D25] bg-[#0A0A09] px-2.5 font-mono text-xs text-[#F5F1E8]"
                >
                  <option value="xlayer-live">Live X Layer (196)</option>
                  <option value="local-tap02">Fast Local Check</option>
                </select>
              </div>
            </div>

            <textarea
              rows={11}
              value={rawLogInput}
              onChange={(e) => setRawLogInput(e.target.value)}
              placeholder={`{\n  "domain": "checkout-api",\n  "name": "Webhook double-debit incident",\n  "initialState": { "balance": 90 },\n  "events": [\n    { "id": "tx-1", "type": "order.debited", "field": "balance", "delta": -25, "observed": { "balance": 40 } }\n  ],\n  "assertions": [\n    { "id": "min-bal", "field": "balance", "op": "gte", "value": 50, "description": "Balance >= 50" }\n  ]\n}`}
              className="w-full rounded-lg border border-[#302D25] bg-[#0A0A09] p-3.5 font-mono text-xs text-[#F5F1E8] placeholder:text-[#4F5E6D] focus:border-[#F2A900] focus:outline-none"
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                onClick={() => void handleRunRawTrace()}
                loading={traceRunning}
                disabled={!rawLogInput.trim()}
              >
                <Play className="h-4 w-4" />
                Parse Trace &amp; Execute on X Layer
              </Button>
              {rawLogInput && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setRawLogInput("");
                    setTraceError(null);
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
          </Card>

          {traceError && (
            <ErrorBanner title="Trace parse / replay error" message={traceError} />
          )}

          {capturedResult && (
            <Card className="border-[#25B47A]/40 bg-[#25B47A]/[0.06] p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#25B47A]" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#A7F3D0]">
                    Executable Replay Capsule Created From App Trace
                  </div>
                  <div className="mt-2 space-y-1 font-mono text-xs text-[#D4D4E2]">
                    <div>ID: {capturedResult.capsule.capsule_id}</div>
                    <div className="break-all">
                      SHA-256: {capturedResult.capsule.integrity.manifest_hash}
                    </div>
                    <div>
                      Outcome:{" "}
                      {capturedResult.capsule.divergence_summary.has_divergence
                        ? `First divergence at #${capturedResult.capsule.divergence_summary.first_divergent_sequence} (${capturedResult.capsule.divergence_summary.first_divergent_event_id})`
                        : "Zero divergence"}
                    </div>
                  </div>
                  <div className="mt-4 space-y-3">
                    <Link
                      href={`/replay?capsule=${encodeURIComponent(capturedResult.capsule.capsule_id)}`}
                    >
                      <Button size="sm">Open in Replay Studio</Button>
                    </Link>
                    <TeamShareBar capsule={capturedResult.capsule} />
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 3: BUILT-IN REFERENCE SCENARIOS */}
      {tab === "demos" && (
        <div className="mt-8 space-y-6">
          <Card className="p-6 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-[#F5F1E8]">
                Quick-Run Reference Scenarios
              </h2>
              <p className="mt-1 text-xs leading-5 text-[#A5A195]">
                Example scenarios to test DSRN immediately—DSRN works on any
                stateful application domain via the Custom Builder, Log Trace
                tab, or SDK.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setDemoDomain("withdrawal")}
                className={`rounded-xl border p-5 text-left transition-colors cursor-pointer ${
                  demoDomain === "withdrawal"
                    ? "border-[#F2A900] bg-[#F2A900]/12"
                    : "border-[#302D25] bg-[#0A0A09] hover:border-[#464135]"
                }`}
              >
                <div className="font-mono text-xs font-semibold text-[#FFBD45]">
                  withdrawal.rcap
                </div>
                <div className="mt-1 text-sm font-semibold text-[#F5F1E8]">
                  Withdrawal Stale Balance
                </div>
                <p className="mt-1.5 text-xs leading-5 text-[#A5A195]">
                  $0 → +$100 → −$30 → +$10 → $80 → −$50. TapeOut #16 expects $30
                  ACCEPTED; app observes $80 REJECTED.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setDemoDomain("game-state")}
                className={`rounded-xl border p-5 text-left transition-colors cursor-pointer ${
                  demoDomain === "game-state"
                    ? "border-[#F2A900] bg-[#F2A900]/12"
                    : "border-[#302D25] bg-[#0A0A09] hover:border-[#464135]"
                }`}
              >
                <div className="font-mono text-xs text-[#8E897C]">
                  game-state
                </div>
                <div className="mt-1 text-sm font-semibold text-[#F5F1E8]">
                  Multiplayer Game Desync
                </div>
                <p className="mt-1.5 text-xs leading-5 text-[#A5A195]">
                  Two players + 2D coordinate arena. clientB applies a duplicate
                  item event at step #4.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setDemoDomain("ledger-checkout")}
                className={`rounded-xl border p-5 text-left transition-colors cursor-pointer ${
                  demoDomain === "ledger-checkout"
                    ? "border-[#F2A900] bg-[#F2A900]/12"
                    : "border-[#302D25] bg-[#0A0A09] hover:border-[#464135]"
                }`}
              >
                <div className="font-mono text-xs text-[#8E897C]">
                  ledger-checkout
                </div>
                <div className="mt-1 text-sm font-semibold text-[#F5F1E8]">
                  Checkout Double-Charge
                </div>
                <p className="mt-1.5 text-xs leading-5 text-[#A5A195]">
                  Two backend checkout nodes. nodeB double-charges a retried
                  payment webhook at tx-3.
                </p>
              </button>
            </div>

            {demoDomain !== "withdrawal" && (
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-[#D4D4E2] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={injectDesyncBug}
                    onChange={(e) => setInjectDesyncBug(e.target.checked)}
                    className="accent-[#F2A900]"
                  />
                  Include desync bug (uncheck for fixed regression run)
                </label>
              </div>
            )}

            <Button onClick={() => void handleRunBuiltinDemo()} loading={running}>
              <Play className="h-4 w-4" />
              Capture Reference Scenario on X Layer
            </Button>
          </Card>

          {captureError && (
            <ErrorBanner title="Capture failed" message={captureError} />
          )}

          {capturedResult && (
            <Card className="border-[#25B47A]/40 bg-[#25B47A]/[0.06] p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="font-mono text-xs text-[#D4D4E2]">
                  Saved {capturedResult.capsule.capsule_id} ·{" "}
                  {truncateHex(capturedResult.capsule.integrity.manifest_hash, 12, 8)}
                </div>
                <Link
                  href={`/replay?capsule=${encodeURIComponent(capturedResult.capsule.capsule_id)}`}
                >
                  <Button size="sm">Open in Replay Studio</Button>
                </Link>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 4: IMPORT CAPSULE (.rcap / JSON) */}
      {tab === "import" && (
        <div className="mt-8 space-y-6">
          <Card className="p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-semibold text-[#F5F1E8]">
                  Import Replay Capsule v1 (.rcap / JSON)
                </h2>
                <p className="mt-1 text-xs leading-5 text-[#A5A195]">
                  Schema validation and canonical SHA-256 fingerprint checking
                  run before importing.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#38342B] bg-transparent px-3.5 py-2 text-xs font-medium text-[#E2E2EE] hover:border-[#F2A900]">
                <Upload className="h-3.5 w-3.5" />
                Upload .rcap / .json
                <input
                  type="file"
                  accept=".rcap,.json,application/json"
                  onChange={(e) => void handleFileUpload(e)}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              rows={11}
              value={jsonInput}
              onChange={(e) => {
                setJsonInput(e.target.value);
                setImportReport(null);
              }}
              placeholder='Paste any Replay Capsule v1 JSON here (format: "dsrn.replay-capsule")...'
              className="mt-4 w-full rounded-lg border border-[#302D25] bg-[#0A0A09] p-3.5 font-mono text-xs text-[#E2E2EE] placeholder:text-[#5A5A70] focus:border-[#F2A900] focus:outline-none"
            />

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <Button
                onClick={() => void handleValidateImport()}
                loading={verifyingImport}
                disabled={!jsonInput.trim()}
              >
                <FileJson className="h-4 w-4" />
                Validate Schema &amp; Fingerprint
              </Button>
              {capsules[0] && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setJsonInput(JSON.stringify(capsules[0]!.capsule, null, 2))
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
                  ? "border-[#25B47A]/40 bg-[#25B47A]/[0.06]"
                  : "border-[#E65B48]/40 bg-[#E65B48]/[0.07]"
              }`}
            >
              <div className="flex items-start gap-3">
                {importReport.verification.valid ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#25B47A]" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#E65B48]" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#F5F1E8]">
                    {importReport.verification.valid
                      ? "Schema & Canonical SHA-256 Fingerprint Verified"
                      : "Capsule Validation Failed"}
                  </div>
                  {importReport.verification.computedHash && (
                    <div className="mt-2 font-mono text-xs text-[#C4C4D4]">
                      Recomputed:{" "}
                      {truncateHex(
                        importReport.verification.computedHash,
                        18,
                        12,
                      )}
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
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#A5A195]">
          Loading scenario builder...
        </div>
      }
    >
      <NewCapsuleWizardInner />
    </Suspense>
  );
}
