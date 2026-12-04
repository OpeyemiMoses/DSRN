"use client";

import React, { useState } from "react";
import { CheckCircle2, Play, RotateCcw } from "lucide-react";
import { Badge, Button, Card, ErrorBanner, Tabs } from "@/components/ui";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";

type CircuitTab = "adder8" | "alu4" | "statefulRefLatch";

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
      <div className="flex items-center justify-between font-mono text-[11px] text-[#8E8EA3]">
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
                  ? "border-[#10B981]/60 bg-[#10B981]/20 text-[#A7F3D0]"
                  : "border-[#8B5CF6]/70 bg-[#8B5CF6]/20 text-[#EDE9FE]"
                : "border-[#232334] bg-[#0B0B0F] text-[#6F6F85]"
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
  const [circuit, setCircuit] = useState<CircuitTab>("adder8");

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
  const [beatCount, setBeatCount] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);

  const runLiveEval = async (overrideStateHex?: `0x${string}`) => {
    setLoading(true);
    setError(null);
    try {
      const payload =
        circuit === "adder8"
          ? { circuit, a: a8, b: b8, cin }
          : circuit === "alu4"
            ? { circuit, a: a4, b: b4, op: aluOp }
            : { circuit, stateHex: overrideStateHex ?? latchStateHex };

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
        setLatchStateHex(data.outputs.onChainNewStateHex);
        setBeatCount((c) => c + 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const toBits = (n: number, width: number) =>
    Array.from({ length: width }, (_, i) => (n >> i) & 1);

  const toggleBit = (val: number, bitIdx: number) => val ^ (1 << bitIdx);

  const outputs = (result?.outputs ?? null) as Record<string, unknown> | null;

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <TapeOutMark size={16} className="text-[#C4B5FD]" />
            <h3 className="text-sm font-semibold text-[#F4F4F8]">
              Interactive Live TapeOut Circuit Lab
            </h3>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#10B981]">
              <XLayerMark size={11} className="text-[#F4F4F8]" />
              X Layer 196
            </span>
          </div>
          <p className="mt-1 text-xs text-[#8E8EA3]">
            Toggle individual input bit wires and execute real read-only calls
            directly against live TapeOut circuits on X Layer mainnet.
          </p>
        </div>
      </div>

      <Tabs<CircuitTab>
        className="mt-4"
        value={circuit}
        onChange={(next) => {
          setCircuit(next);
          setResult(null);
          setError(null);
        }}
        items={[
          { id: "adder8", label: "CPU[41] #6 · 8-bit Adder (72 NAND)" },
          { id: "alu4", label: "CPU[41] #9 · 4-bit ALU (137 NAND)" },
          { id: "statefulRefLatch", label: "CPU[2] #10 · Stateful LATCH + REF" },
        ]}
      />

      <div className="mt-5 space-y-5">
        {circuit === "adder8" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-mono text-[11px] text-[#8E8EA3]">
                    Input A (0–255)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={255}
                    value={a8}
                    onChange={(e) =>
                      setA8(Math.max(0, Math.min(255, Number(e.target.value) || 0)))
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#232334] bg-[#0B0B0F] px-3 font-mono text-sm text-[#F4F4F8]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-[#8E8EA3]">
                    Input B (0–255)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={255}
                    value={b8}
                    onChange={(e) =>
                      setB8(Math.max(0, Math.min(255, Number(e.target.value) || 0)))
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#232334] bg-[#0B0B0F] px-3 font-mono text-sm text-[#F4F4F8]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-[#8E8EA3]">
                    Carry-In (cin)
                  </label>
                  <button
                    type="button"
                    onClick={() => setCin((c) => (c === 0 ? 1 : 0))}
                    className="mt-1 h-9 w-full rounded-lg border border-[#232334] bg-[#0B0B0F] font-mono text-sm text-[#C4B5FD] hover:border-[#8B5CF6] cursor-pointer"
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
                    // Two's complement example: 55 - 12 = 55 + (~12 & 0xff) + 1
                    setA8(55);
                    setB8(~12 & 0xff);
                    setCin(1);
                  }}
                >
                  Load 55 − 12 (Two&apos;s Complement)
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-[#1E1E2D] bg-[#0B0B0F] p-4">
              <div className="text-xs font-semibold text-[#F4F4F8]">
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
                    <div className="rounded-lg border border-[#1E1E2D] bg-[#111118] p-2.5">
                      <div className="text-[10px] text-[#6F6F85]">
                        ONCHAIN X LAYER
                      </div>
                      <div className="mt-0.5 text-[#6EE7B7]">
                        {String(outputs.onChainOutputHex)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#1E1E2D] bg-[#111118] p-2.5">
                      <div className="text-[10px] text-[#6F6F85]">
                        LOCAL TAP-02
                      </div>
                      <div className="mt-0.5 text-[#E2E2EE]">
                        {String(outputs.localOutputHex)}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[#A1A1B5]">
                      Block #{String(result.blockNumber)} · 72 NAND gates
                    </span>
                    <Badge tone="success">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Bit-for-Bit Match
                    </Badge>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs text-[#6F6F85]">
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
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-mono text-[11px] text-[#8E8EA3]">
                    A (0–15)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={a4}
                    onChange={(e) =>
                      setA4(Math.max(0, Math.min(15, Number(e.target.value) || 0)))
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#232334] bg-[#0B0B0F] px-3 font-mono text-sm text-[#F4F4F8]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-[#8E8EA3]">
                    B (0–15)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={b4}
                    onChange={(e) =>
                      setB4(Math.max(0, Math.min(15, Number(e.target.value) || 0)))
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#232334] bg-[#0B0B0F] px-3 font-mono text-sm text-[#F4F4F8]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-[#8E8EA3]">
                    Operation
                  </label>
                  <select
                    value={aluOp}
                    onChange={(e) => setAluOp(Number(e.target.value))}
                    className="mt-1 h-9 w-full rounded-lg border border-[#232334] bg-[#0B0B0F] px-2.5 font-mono text-xs text-[#C4B5FD]"
                  >
                    <option value={0}>0: AND</option>
                    <option value={1}>1: OR</option>
                    <option value={2}>2: XOR</option>
                    <option value={3}>3: ADD</option>
                  </select>
                </div>
              </div>

              <BitWireRow
                label={`A bits (${a4})`}
                bits={toBits(a4, 4)}
                onToggle={(i) => setA4((v) => toggleBit(v, i))}
              />
              <BitWireRow
                label={`B bits (${b4})`}
                bits={toBits(b4, 4)}
                onToggle={(i) => setB4((v) => toggleBit(v, i))}
              />

              <Button onClick={() => void runLiveEval()} loading={loading}>
                <Play className="h-4 w-4" />
                Evaluate ALU Live on X Layer
              </Button>
            </div>

            <div className="rounded-xl border border-[#1E1E2D] bg-[#0B0B0F] p-4">
              <div className="text-xs font-semibold text-[#F4F4F8]">
                4-bit ALU Output (137 NAND gates)
              </div>
              {outputs && result?.circuit === "alu4" ? (
                <div className="mt-4 space-y-4">
                  <BitWireRow
                    label={`Result = ${String(outputs.result4)} (carry = ${String(outputs.carryBit)})`}
                    bits={outputs.outputBits as number[]}
                    highlightColor="emerald"
                  />
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-[#6EE7B7]">
                      Onchain: {String(outputs.onChainOutputHex)}
                    </span>
                    <Badge tone="success">Bit-for-Bit Match</Badge>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs text-[#6F6F85]">
                  Run CPU[41] #9 live on X Layer to evaluate bitwise AND, OR,
                  XOR, or 4-bit ADD.
                </p>
              )}
            </div>
          </div>
        )}

        {circuit === "statefulRefLatch" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <p className="text-xs leading-5 text-[#A1A1B5]">
                <strong>CPU[2] #10</strong> is a live 31-byte{" "}
                <span className="font-mono text-[#C4B5FD]">REF</span> circuit
                referencing a 2-latch sequential oscillator on X Layer. Click
                below to advance one hardware clock beat via{" "}
                <span className="font-mono">step()</span> onchain.
              </p>
              <div className="rounded-lg border border-[#1E1E2D] bg-[#0B0B0F] p-3 font-mono text-xs text-[#D4D4E2]">
                Current LATCH State: {latchStateHex} · Beats Clocked: {beatCount}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void runLiveEval()} loading={loading}>
                  <Play className="h-4 w-4" />
                  Clock Next Beat on X Layer (step)
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setLatchStateHex("0x00");
                    setBeatCount(0);
                    setResult(null);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Latches
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-[#1E1E2D] bg-[#0B0B0F] p-4">
              <div className="text-xs font-semibold text-[#F4F4F8]">
                Sequential Beat Output (REF + 2 LATCH bits)
              </div>
              {outputs && result?.circuit === "statefulRefLatch" ? (
                <div className="mt-4 space-y-3 font-mono text-xs">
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
                    <span className="text-[#8E8EA3]">
                      Block #{String(result.blockNumber)}
                    </span>
                    <Badge tone="success">Onchain = Local TAP-02</Badge>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs text-[#6F6F85]">
                  Click &ldquo;Clock Next Beat&rdquo; to step the stateful LATCH
                  circuit live on X Layer mainnet.
                </p>
              )}
            </div>
          </div>
        )}

        {error && <ErrorBanner title="Circuit Lab error" message={error} />}
      </div>
    </Card>
  );
}
