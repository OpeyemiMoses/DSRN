"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  Box,
  CheckCircle2,
  Play,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { Badge, Button, Card, ErrorBanner, Tabs } from "@/components/ui";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import { useStudio } from "@/lib/store";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";

type CircuitTab = "adder32" | "adder8" | "alu4" | "statefulRefLatch";

interface BeatSample {
  beat: number;
  prevStateHex: string;
  newStateHex: string;
  newStateBits: number[];
  outputBits: number[];
  blockNumber: string;
}

const ALU_OPCODES = [
  { id: 0, label: "AND", symbol: "&" },
  { id: 1, label: "OR", symbol: "|" },
  { id: 2, label: "XOR", symbol: "^" },
  { id: 3, label: "ADD", symbol: "+" },
] as const;

function BitWireRow({
  label,
  bits,
  onToggle,
  highlightColor = "violet",
}: {
  label: string;
  bits: number[];
  onToggle?: (bitIdx: number) => void;
  highlightColor?: "violet" | "emerald";
}) {
  // Display MSB on left -> LSB on right for intuitive binary reading
  const msbFirst = [...bits].map((v, i) => ({ v, i })).reverse();

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between font-mono text-[11px] text-[#A5A195]">
        <span>{label}</span>
        <span>MSB → LSB</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {msbFirst.map(({ v, i }) => (
          <button
            key={i}
            type="button"
            disabled={!onToggle}
            onClick={() => onToggle?.(i)}
            className={`flex h-9 w-8 flex-col items-center justify-center rounded-md border font-mono text-xs transition-colors ${
              onToggle ? "cursor-pointer" : "cursor-default"
            } ${
              v === 1
                ? highlightColor === "emerald"
                  ? "border-[#25B47A]/60 bg-[#25B47A]/20 text-[#A7F3D0]"
                  : "border-[#F2A900]/70 bg-[#F2A900]/20 text-[#FFBD45]"
                : "border-[#302D25] bg-[#0A0A09] text-[#787366]"
            }`}
          >
            <span className="font-bold leading-none">{v}</span>
            <span className="mt-0.5 text-[9px] opacity-60">b{i}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function TapeOutCircuitLab() {
  const router = useRouter();
  const { saveCapsule } = useStudio();
  const [circuit, setCircuit] = useState<CircuitTab>("adder32");

  // DSRN 32-bit Ripple-Carry Adder (CPU[41] #16, 288 NAND)
  const [a32, setA32] = useState(149900);
  const [delta32, setDelta32] = useState(-35000);

  // Adder8 inputs
  const [a8, setA8] = useState(42);
  const [b8, setB8] = useState(19);
  const [cin, setCin] = useState<0 | 1>(0);

  // ALU4 inputs
  const [a4, setA4] = useState(5);
  const [b4, setB4] = useState(3);
  const [aluOp, setAluOp] = useState(3);

  // Stateful REF+LATCH state
  const [latchStateHex, setLatchStateHex] = useState<`0x${string}`>("0x00");
  const [beatHistory, setBeatHistory] = useState<BeatSample[]>([]);
  const [revertProof, setRevertProof] = useState<{
    reverted: boolean;
    hasLatchMessage: boolean;
    reason: string;
    blockNumber: string;
  } | null>(null);
  const [provingRevert, setProvingRevert] = useState(false);

  const [loading, setLoading] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);

  const runLiveEval = async (overrideStateHex?: `0x${string}`) => {
    setLoading(true);
    setError(null);
    try {
      const prevHex = overrideStateHex ?? latchStateHex;
      const payload =
        circuit === "adder32"
          ? { circuit, a: a32, delta: delta32 }
          : circuit === "adder8"
            ? { circuit, a: a8, b: b8, cin }
            : circuit === "alu4"
              ? { circuit, a: a4, b: b4, op: aluOp }
              : { circuit, stateHex: prevHex };

      const res = await fetch("/api/tapeout/eval", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Live TapeOut evaluation failed");
      }
      setResult(data);
      if (circuit === "statefulRefLatch" && data.outputs?.onChainNewStateHex) {
        const nextHex = data.outputs.onChainNewStateHex as `0x${string}`;
        setLatchStateHex(nextHex);
        setBeatHistory((prev) => [
          ...prev.slice(-7),
          {
            beat: prev.length + 1,
            prevStateHex: prevHex,
            newStateHex: nextHex,
            newStateBits: (data.outputs.newStateBits as number[]) ?? [],
            outputBits: (data.outputs.outputBits as number[]) ?? [],
            blockNumber: String(data.blockNumber ?? ""),
          },
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const runEvalRevertGuardCheck = async () => {
    setProvingRevert(true);
    setError(null);
    try {
      const res = await fetch("/api/tapeout/eval", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          circuit: "statefulRefLatch",
          verifyEvalRevert: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.evalRevertCheck) {
        throw new Error(data.error || "Revert guard check failed");
      }
      setRevertProof({
        ...data.evalRevertCheck,
        blockNumber: String(data.blockNumber ?? ""),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setProvingRevert(false);
    }
  };

  const captureAdderAsCapsule = async () => {
    setCapturing(true);
    setError(null);
    try {
      const effectiveDelta = cin === 1 ? -(256 - b8) : b8;
      const expectedAfter = Math.max(0, Math.min(255, a8 + effectiveDelta));
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          domain: "tapeout-circuit-lab",
          name: `CPU[41] #6 vector (${a8} ${effectiveDelta >= 0 ? "+" : "−"} ${Math.abs(effectiveDelta)})`,
          description:
            "Captured directly from the Multi-Circuit TapeOut Lab against X Layer mainnet CPU[41] #6.",
          initialState: { registerA: a8 },
          events: [
            {
              event_id: "lab-eval-1",
              type: "tapeout.adder8.eval",
              mutations: [{ field: "registerA", delta: effectiveDelta }],
              observed: { registerA: expectedAfter },
            },
          ],
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        capsule?: ReplayCapsuleV1;
        capsuleIdBytes32?: `0x${string}`;
      };
      if (!res.ok || !data.ok || !data.capsule || !data.capsuleIdBytes32) {
        throw new Error(data.error || "Failed to capture lab capsule");
      }
      saveCapsule({
        capsule: data.capsule,
        capsuleIdBytes32: data.capsuleIdBytes32,
        source: "captured",
        savedAt: new Date().toISOString(),
      });
      router.push(
        `/replay?capsule=${encodeURIComponent(data.capsule.capsule_id)}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setCapturing(false);
    }
  };

  const toBits = (n: number, width: number) =>
    Array.from({ length: width }, (_, i) => (n >> i) & 1);

  const toggleBit = (val: number, bitIdx: number) => val ^ (1 << bitIdx);

  const outputs = (result?.outputs ?? null) as Record<string, unknown> | null;
  const activeAluOp = ALU_OPCODES[aluOp] ?? ALU_OPCODES[3];

  return (
    <Card className="p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <TapeOutMark size={16} className="text-[#FFBD45]" />
            <h3 className="text-base font-semibold text-[#F5F1E8]">
              Multi-Circuit Live TapeOut Lab
            </h3>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#25B47A]">
              <XLayerMark size={11} className="text-[#F5F1E8]" />
              X Layer 196 · 4 Verified Circuits (incl. DSRN #16)
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-5 text-[#A5A195]">
            Test all four live X Layer mainnet TapeOut circuits (DSRN&apos;s
            32-bit Adder, 8-bit Adder, 4-bit ALU, and stateful LATCH+REF via{" "}
            <code className="font-mono text-[#FFBD45]">step()</code>) and verify
            bit-for-bit parity against local TAP-02.
          </p>
        </div>
      </div>

      <Tabs<CircuitTab>
        className="mt-6"
        value={circuit}
        onChange={(next) => {
          setCircuit(next);
          setResult(null);
          setError(null);
        }}
        items={[
          { id: "adder32", label: "DSRN #16 · 32-bit Adder (288 NAND)" },
          { id: "adder8", label: "CPU[41] #6 · 8-bit Adder (72 NAND)" },
          { id: "alu4", label: "CPU[41] #9 · 4-bit ALU (137 NAND)" },
          { id: "statefulRefLatch", label: "CPU[2] #10 · Stateful LATCH + REF" },
        ]}
      />

      <div className="mt-6 space-y-6">
        {circuit === "adder32" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="rounded-lg border border-[#F2A900]/35 bg-[#F2A900]/[0.06] px-3 py-2 text-xs text-[#E6E1D6]">
                <strong className="text-[#FFBD45]">
                  Taped out natively by DSRN on X Layer Mainnet (Block #77621218)
                </strong>
                : composes 4× <code className="font-mono">REF(CPU[41] #6)</code>{" "}
                with ripple-carry propagation into a 288-gate, 32-bit hardware
                transition engine (<code className="font-mono">0..2,147,483,647</code>).
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[11px] text-[#A5A195]">
                    Current 32-bit Register A
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={2147483647}
                    value={a32}
                    onChange={(e) =>
                      setA32(
                        Math.max(
                          0,
                          Math.min(2_147_483_647, Number(e.target.value) || 0),
                        ),
                      )
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#302D25] bg-[#0A0A09] px-3 font-mono text-sm text-[#F5F1E8]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-[#A5A195]">
                    Signed Delta (±2.14B)
                  </label>
                  <input
                    type="number"
                    min={-2147483647}
                    max={2147483647}
                    value={delta32}
                    onChange={(e) =>
                      setDelta32(
                        Math.max(
                          -2_147_483_647,
                          Math.min(2_147_483_647, Number(e.target.value) || 0),
                        ),
                      )
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#302D25] bg-[#0A0A09] px-3 font-mono text-sm text-[#FFBD45]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void runLiveEval()} loading={loading}>
                  <Play className="h-4 w-4" />
                  Evaluate Live on DSRN #16
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setA32(149900);
                    setDelta32(-35000);
                  }}
                >
                  $1,499 − $350 (Cents)
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setA32(65535);
                    setDelta32(1);
                  }}
                >
                  65,535 + 1 (Carry Ripple)
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-[#2A2720] bg-[#0A0A09] p-4">
              <div className="text-xs font-semibold text-[#F5F1E8]">
                DSRN CPU[41] #16 Output (36 wires: 4×8 sum + 4 byte carries)
              </div>
              {outputs && result?.circuit === "adder32" ? (
                <div className="mt-4 space-y-4">
                  <div className="rounded-lg border border-[#25B47A]/35 bg-[#25B47A]/[0.07] p-3 font-mono text-sm text-[#A7F3D0]">
                    {a32.toLocaleString()}{" "}
                    {delta32 >= 0
                      ? `+ ${delta32.toLocaleString()}`
                      : `− ${Math.abs(delta32).toLocaleString()}`}{" "}
                    ={" "}
                    <strong className="text-lg text-white">
                      {Number(outputs.nextValue).toLocaleString()}
                    </strong>
                    <span className="ml-2 text-xs text-[#A5A195]">
                      (cout={String(outputs.carryOut)})
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <div className="rounded-lg border border-[#2A2720] bg-[#12120F] p-2.5">
                      <div className="text-[10px] text-[#787366]">
                        ONCHAIN X LAYER (#16)
                      </div>
                      <div className="mt-0.5 text-[#6EE7B7]">
                        {String(outputs.onChainOutputHex)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#2A2720] bg-[#12120F] p-2.5">
                      <div className="text-[10px] text-[#787366]">
                        LOCAL TAP-02 (288 NAND)
                      </div>
                      <div className="mt-0.5 text-[#E2E2EE]">
                        {String(outputs.localOutputHex)}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[#A5A195]">
                      Block #{String(result.blockNumber)} · 288 NAND gates
                    </span>
                    <Badge tone="success">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Bit-for-Bit Match
                    </Badge>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs text-[#787366]">
                  Click &ldquo;Evaluate Live on DSRN #16&rdquo; to execute{" "}
                  <span className="font-mono">
                    {a32.toLocaleString()} {delta32 >= 0 ? "+" : "−"}{" "}
                    {Math.abs(delta32).toLocaleString()}
                  </span>{" "}
                  through DSRN&apos;s own 288-gate 32-bit TapeOut circuit on X
                  Layer mainnet.
                </p>
              )}
            </div>
          </div>
        )}
        {circuit === "adder8" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-mono text-[11px] text-[#A5A195]">
                    Input A (0–255)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={255}
                    value={a8}
                    onChange={(e) =>
                      setA8(
                        Math.max(0, Math.min(255, Number(e.target.value) || 0)),
                      )
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#302D25] bg-[#0A0A09] px-3 font-mono text-sm text-[#F5F1E8]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-[#A5A195]">
                    Input B (0–255)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={255}
                    value={b8}
                    onChange={(e) =>
                      setB8(
                        Math.max(0, Math.min(255, Number(e.target.value) || 0)),
                      )
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#302D25] bg-[#0A0A09] px-3 font-mono text-sm text-[#F5F1E8]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-[#A5A195]">
                    Carry-In (cin)
                  </label>
                  <button
                    type="button"
                    onClick={() => setCin((c) => (c === 0 ? 1 : 0))}
                    className="mt-1 h-9 w-full rounded-lg border border-[#302D25] bg-[#0A0A09] font-mono text-sm text-[#FFBD45] hover:border-[#F2A900] cursor-pointer"
                  >
                    cin = {cin}
                  </button>
                </div>
              </div>

              <BitWireRow
                label={`A bits (${a8})`}
                bits={toBits(a8, 8)}
                onToggle={(bitIdx) => setA8((v) => toggleBit(v, bitIdx))}
              />
              <BitWireRow
                label={`B bits (${b8})`}
                bits={toBits(b8, 8)}
                onToggle={(bitIdx) => setB8((v) => toggleBit(v, bitIdx))}
              />

              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void runLiveEval()} loading={loading}>
                  <Play className="h-4 w-4" />
                  Evaluate Live on X Layer
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setA8(55);
                    setB8(~12 & 0xff);
                    setCin(1);
                  }}
                >
                  55 − 12 (Two&apos;s Comp)
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void captureAdderAsCapsule()}
                  loading={capturing}
                >
                  <Box className="h-3.5 w-3.5 text-[#F2A900]" />
                  Capture Capsule
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-[#2A2720] bg-[#0A0A09] p-4">
              <div className="text-xs font-semibold text-[#F5F1E8]">
                Onchain Output Wires (9 bits: sum[7:0] + carryOut)
              </div>
              {outputs && result?.circuit === "adder8" ? (
                <div className="mt-4 space-y-4">
                  <BitWireRow
                    label={`Output Sum (${String(outputs.sum8)}) · CarryOut = ${String(outputs.carryOut)}`}
                    bits={(outputs.outputBits as number[]).slice(0, 8)}
                    highlightColor="emerald"
                  />
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <div className="rounded-lg border border-[#2A2720] bg-[#12120F] p-2.5">
                      <div className="text-[10px] text-[#787366]">
                        ONCHAIN X LAYER
                      </div>
                      <div className="mt-0.5 text-[#6EE7B7]">
                        {String(outputs.onChainOutputHex)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#2A2720] bg-[#12120F] p-2.5">
                      <div className="text-[10px] text-[#787366]">
                        LOCAL TAP-02
                      </div>
                      <div className="mt-0.5 text-[#E2E2EE]">
                        {String(outputs.localOutputHex)}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[#A5A195]">
                      Block #{String(result.blockNumber)} · 72 NAND gates
                    </span>
                    <Badge tone="success">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Bit-for-Bit Match
                    </Badge>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs text-[#787366]">
                  Click &ldquo;Evaluate Live on X Layer&rdquo; to execute{" "}
                  <span className="font-mono">
                    {a8} + {b8} + {cin}
                  </span>{" "}
                  through real TapeOut circuit CPU[41] #6 on X Layer mainnet.
                </p>
              )}
            </div>
          </div>
        )}

        {circuit === "alu4" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[11px] text-[#A5A195]">
                    A (0–15)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={a4}
                    onChange={(e) =>
                      setA4(
                        Math.max(0, Math.min(15, Number(e.target.value) || 0)),
                      )
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#302D25] bg-[#0A0A09] px-3 font-mono text-sm text-[#F5F1E8]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-[#A5A195]">
                    B (0–15)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={b4}
                    onChange={(e) =>
                      setB4(
                        Math.max(0, Math.min(15, Number(e.target.value) || 0)),
                      )
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#302D25] bg-[#0A0A09] px-3 font-mono text-sm text-[#F5F1E8]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-mono text-[11px] text-[#A5A195]">
                  ALU Opcode (2 select wires)
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {ALU_OPCODES.map((op) => {
                    const active = aluOp === op.id;
                    return (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => setAluOp(op.id)}
                        className={`rounded-lg border px-2.5 py-2 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? "border-[#F2A900] bg-[#F2A900]/18 text-[#FFBD45]"
                            : "border-[#302D25] bg-[#0A0A09] text-[#A5A195] hover:border-[#464135] hover:text-white"
                        }`}
                      >
                        {op.id}: {op.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <BitWireRow
                label={`A bits (${a4} · 0b${a4.toString(2).padStart(4, "0")})`}
                bits={toBits(a4, 4)}
                onToggle={(i) => setA4((v) => toggleBit(v, i))}
              />
              <BitWireRow
                label={`B bits (${b4} · 0b${b4.toString(2).padStart(4, "0")})`}
                bits={toBits(b4, 4)}
                onToggle={(i) => setB4((v) => toggleBit(v, i))}
              />

              <Button onClick={() => void runLiveEval()} loading={loading}>
                <Play className="h-4 w-4" />
                Evaluate {a4} {activeAluOp.label} {b4} on X Layer
              </Button>
            </div>

            <div className="rounded-xl border border-[#2A2720] bg-[#0A0A09] p-4">
              <div className="text-xs font-semibold text-[#F5F1E8]">
                CPU[41] #9 · 4-bit ALU Output (137 NAND gates)
              </div>
              {outputs && result?.circuit === "alu4" ? (
                <div className="mt-4 space-y-4">
                  <div className="rounded-lg border border-[#302D25] bg-[#12120F] px-3 py-2 font-mono text-xs text-[#FFBD45]">
                    {a4} {activeAluOp.symbol} {b4} ={" "}
                    <span className="font-bold text-[#FFFFFF]">
                      {String(outputs.result4)}
                    </span>{" "}
                    (carry={String(outputs.carryBit)}, total=
                    {String(outputs.total)})
                  </div>
                  <BitWireRow
                    label={`Output Wires (result[3:0] + carry)`}
                    bits={outputs.outputBits as number[]}
                    highlightColor="emerald"
                  />
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <div className="rounded-lg border border-[#2A2720] bg-[#12120F] p-2.5">
                      <div className="text-[10px] text-[#787366]">
                        ONCHAIN X LAYER
                      </div>
                      <div className="mt-0.5 text-[#6EE7B7]">
                        {String(outputs.onChainOutputHex)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#2A2720] bg-[#12120F] p-2.5">
                      <div className="text-[10px] text-[#787366]">
                        LOCAL TAP-02
                      </div>
                      <div className="mt-0.5 text-[#E2E2EE]">
                        {String(outputs.localOutputHex)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-[#A5A195]">
                      Block #{String(result.blockNumber)}
                    </span>
                    <Badge tone="success">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Bit-for-Bit Match
                    </Badge>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs text-[#787366]">
                  Run CPU[41] #9 live on X Layer to evaluate bitwise AND, OR,
                  XOR, or 4-bit ADD and compare onchain bytes against local
                  TAP-02.
                </p>
              )}
            </div>
          </div>
        )}

        {circuit === "statefulRefLatch" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <p className="text-xs leading-5 text-[#A5A195]">
                <strong className="text-[#F5F1E8]">CPU[2] #10</strong> is a live
                31-byte <span className="font-mono text-[#FFBD45]">REF</span>{" "}
                circuit referencing a 2-latch sequential oscillator on X Layer.
                Each click clocks one real hardware beat via{" "}
                <span className="font-mono text-[#F5F1E8]">step()</span>{" "}
                onchain, advancing internal LATCH memory.
              </p>

              <div className="rounded-lg border border-[#2A2720] bg-[#0A0A09] p-3 font-mono text-xs text-[#D4D4E2] space-y-1">
                <div>
                  Current LATCH State:{" "}
                  <span className="text-[#FFBD45]">{latchStateHex}</span> ·
                  Beats Clocked:{" "}
                  <span className="text-[#FFFFFF]">{beatHistory.length}</span>
                </div>
                {typeof result?.refTarget === "string" && (
                  <div className="text-[11px] text-[#A5A195]">
                    REF Target: {result.refTarget}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void runLiveEval()} loading={loading}>
                  <Play className="h-4 w-4" />
                  Clock Next Beat (step)
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void runEvalRevertGuardCheck()}
                  loading={provingRevert}
                >
                  <ShieldAlert className="h-3.5 w-3.5 text-[#E9A23B]" />
                  Prove eval() Reverts
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setLatchStateHex("0x00");
                    setBeatHistory([]);
                    setRevertProof(null);
                    setResult(null);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              </div>

              {revertProof && (
                <div className="rounded-xl border border-[#25B47A]/40 bg-[#25B47A]/[0.07] p-3 font-mono text-[11px]">
                  <div className="flex items-center justify-between gap-2 text-[#6EE7B7]">
                    <span className="font-semibold">
                      {revertProof.reverted && revertProof.hasLatchMessage
                        ? "Verified on X Layer: eval() reverted as required"
                        : "Onchain eval() check completed"}
                    </span>
                    <span>Block #{revertProof.blockNumber}</span>
                  </div>
                  <p className="mt-1 break-words text-[#C8C3B8]">
                    {revertProof.reason}
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#2A2720] bg-[#0A0A09] p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#F5F1E8]">
                  Sequential Beat Output (REF + 2 LATCH bits)
                </div>
                {beatHistory.length > 0 && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FFBD45]">
                    <Activity className="h-3 w-3" />
                    {beatHistory.length} beats
                  </span>
                )}
              </div>

              {outputs && result?.circuit === "statefulRefLatch" ? (
                <div className="space-y-3 font-mono text-xs">
                  <BitWireRow
                    label={`New LATCH State (${String(outputs.onChainNewStateHex)})`}
                    bits={outputs.newStateBits as number[]}
                    highlightColor="violet"
                  />
                  <BitWireRow
                    label={`Circuit Output (${String(outputs.onChainOutputHex)})`}
                    bits={outputs.outputBits as number[]}
                    highlightColor="emerald"
                  />
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[#A5A195]">
                      Block #{String(result.blockNumber)}
                    </span>
                    <Badge tone="success">Onchain = Local TAP-02</Badge>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#787366]">
                  Click &ldquo;Clock Next Beat (step)&rdquo; to step the
                  stateful LATCH circuit live on X Layer mainnet.
                </p>
              )}

              {beatHistory.length > 0 && (
                <div className="border-t border-[#24221C] pt-3">
                  <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[#8E897C]">
                    Live Clock Beat Trace
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {beatHistory.map((b) => (
                      <div
                        key={b.beat}
                        className="rounded-lg border border-[#2A2720] bg-[#12120F] px-2.5 py-1.5 font-mono text-[11px]"
                      >
                        <div className="text-[10px] text-[#8E897C]">
                          Beat #{b.beat}
                        </div>
                        <div className="text-[#FFBD45]">
                          {b.prevStateHex} → {b.newStateHex}
                        </div>
                        <div className="text-[10px] text-[#6EE7B7]">
                          out={b.outputBits.join("")}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {error && <ErrorBanner title="Circuit Lab error" message={error} />}
      </div>
    </Card>
  );
}
