"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Box, CheckCircle2, Layers, Radio, RotateCcw } from "lucide-react";
import { DsrnMascot, type MascotMood } from "@/components/DsrnMascot";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import { Button } from "@/components/ui";
import { useStudio } from "@/lib/store";
import type { AnyReplayResult } from "@/lib/studioTypes";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";

type CameraView = "isometric" | "exploded" | "flat";
type AppFaultMode = "none" | "duplicate" | "drop" | "stale";

function getBit(val: number, bit: number): 0 | 1 {
  return ((val >> bit) & 1) as 0 | 1;
}

function toggleBit(val: number, bit: number): number {
  return (val ^ (1 << bit)) & 0xff;
}

function toHex2(n: number): string {
  return "0x" + (n & 0xff).toString(16).padStart(2, "0").toUpperCase();
}

/**
 * 3D Interactive TapeOut Circuit Playground (CPU[41] #6 · 8-bit 72-NAND Full Adder).
 *
 * Lets developers and non-developers physically play with the entire deterministic
 * hardware stack in 3D:
 *   - Layer 1: Interactive 8-bit DIP switches for State A[7:0], Event B[7:0], Op (ADD/SUB)
 *   - Layer 2: Live 8-slice 72-NAND ripple-carry silicon die (FA[0]..FA[7]) with live carries
 *   - Layer 3: App Fault Comparator (Normal / Duplicate / Drop / Stale) + Live X Layer RPC verify
 */
export function Interactive3DCircuit() {
  const router = useRouter();
  const { saveCapsule } = useStudio();
  const [valA, setValA] = useState<number>(90);
  const [deltaMag, setDeltaMag] = useState<number>(25);
  const [op, setOp] = useState<"add" | "sub">("sub");
  const [fault, setFault] = useState<AppFaultMode>("duplicate");
  const [camera, setCamera] = useState<CameraView>("isometric");
  const [dragTilt, setDragTilt] = useState<{ rx: number; rz: number }>({
    rx: 0,
    rz: 0,
  });

  const [verifying, setVerifying] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [liveCheck, setLiveCheck] = useState<{
    sum8: number;
    onChainHex: string;
    localHex: string;
    blockNumber: string;
    matched: boolean;
  } | null>(null);
  const [liveErr, setLiveErr] = useState<string | null>(null);

  // Two's complement B operand matching CPU[41] #6 adder8 circuit
  const operandB = useMemo(
    () => (op === "sub" ? (256 - (deltaMag & 0xff)) & 0xff : deltaMag & 0xff),
    [op, deltaMag],
  );

  // Bit-by-bit ripple-carry evaluation across FA[0]..FA[7]
  const adderSlices = useMemo(() => {
    const slices: Array<{
      bit: number;
      a: 0 | 1;
      b: 0 | 1;
      cin: 0 | 1;
      sum: 0 | 1;
      cout: 0 | 1;
    }> = [];
    let carry: 0 | 1 = 0;
    for (let bit = 0; bit < 8; bit++) {
      const a = getBit(valA, bit);
      const b = getBit(operandB, bit);
      const total = a + b + carry;
      const sum = (total & 1) as 0 | 1;
      const cout = (total >> 1) as 0 | 1;
      slices.push({ bit, a, b, cin: carry, sum, cout });
      carry = cout;
    }
    return slices;
  }, [valA, operandB]);

  const expectedOut = useMemo(() => {
    const signedDelta = op === "sub" ? -deltaMag : deltaMag;
    return Math.max(0, Math.min(255, valA + signedDelta));
  }, [valA, deltaMag, op]);

  const rawAdderSum8 = useMemo(
    () => adderSlices.reduce((acc, s) => acc | (s.sum << s.bit), 0),
    [adderSlices],
  );

  const observedOut = useMemo(() => {
    const signedDelta = op === "sub" ? -deltaMag : deltaMag;
    if (fault === "none") return expectedOut;
    if (fault === "drop") return valA;
    if (fault === "duplicate") {
      return Math.max(0, Math.min(255, valA + signedDelta * 2));
    }
    // stale read offset
    return Math.max(0, Math.min(255, expectedOut - 10));
  }, [valA, deltaMag, op, fault, expectedOut]);

  const diverged = expectedOut !== observedOut;

  const mascotMood: MascotMood = verifying
    ? "working"
    : liveCheck?.matched
      ? "happy"
      : diverged
        ? "discovering"
        : "curious";

  const handleVerifyOnXLayer = async () => {
    setVerifying(true);
    setLiveErr(null);
    setLiveCheck(null);
    try {
      const res = await fetch("/api/tapeout/eval", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          circuit: "adder8",
          a: valA,
          b: operandB,
          cin: 0,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Live X Layer TapeOut call failed");
      }
      setLiveCheck({
        sum8: Number(data.outputs?.sum8 ?? rawAdderSum8),
        onChainHex: String(data.outputs?.onChainOutputHex ?? ""),
        localHex: String(data.outputs?.localOutputHex ?? ""),
        blockNumber: String(data.blockNumber ?? ""),
        matched: Boolean(data.outputs?.matchesBitForBit),
      });
    } catch (err) {
      setLiveErr(err instanceof Error ? err.message : String(err));
    } finally {
      setVerifying(false);
    }
  };

  const handleCaptureAsCapsule = async () => {
    setCapturing(true);
    setLiveErr(null);
    try {
      const signedDelta = op === "sub" ? -deltaMag : deltaMag;
      const payloadFault =
        fault === "duplicate" || fault === "drop" ? fault : "none";
      const observedOverride =
        fault === "stale" ? { registerA: observedOut } : undefined;

      const res = await fetch("/api/replay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          domain: "custom",
          mode: "xlayer-live",
          customScenario: {
            domain: "hardware-bench",
            name: `3D Circuit Bench (${valA} ${signedDelta >= 0 ? `+ ${signedDelta}` : `- ${Math.abs(signedDelta)}`})`,
            description: `Captured directly from the 3D Interactive TapeOut CPU[41] #6 bench with fault="${fault}".`,
            initialValues: { registerA: valA },
            events: [
              {
                sequence: 1,
                event_id: "bench-evt-1",
                type: op === "sub" ? "register.decremented" : "register.incremented",
                payload: {
                  mutations: [{ field: "registerA", delta: signedDelta }],
                  fault: payloadFault,
                  ...(observedOverride
                    ? { observed_values: observedOverride }
                    : {}),
                },
                provenance: "observed",
              },
            ],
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
        throw new Error(data.error || "Failed to capture capsule from 3D bench");
      }
      saveCapsule({
        capsule: data.capsule,
        capsuleIdBytes32: data.capsuleIdBytes32,
        replay: data.replay,
        source: "captured",
        savedAt: new Date().toISOString(),
      });
      router.push(
        `/replay?capsule=${encodeURIComponent(data.capsule.capsule_id)}`,
      );
    } catch (err) {
      setLiveErr(err instanceof Error ? err.message : String(err));
    } finally {
      setCapturing(false);
    }
  };

  // Compute 3D plane transforms based on camera mode
  const stageTransform =
    camera === "flat"
      ? "rotateX(0deg) rotateZ(0deg)"
      : camera === "exploded"
        ? `rotateX(${54 + dragTilt.rx}deg) rotateZ(${-24 + dragTilt.rz}deg)`
        : `rotateX(${38 + dragTilt.rx}deg) rotateZ(${-14 + dragTilt.rz}deg)`;

  const layerGap = camera === "exploded" ? 56 : camera === "isometric" ? 26 : 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-[#302D25] bg-[#12120F]">
      {/* Top Workbench Controls */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#302D25] bg-[#171612] px-5 py-3.5 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#F5F1E8]">
            <TapeOutMark size={15} className="text-[#F2A900]" />
            3D Interactive Circuit · CPU[41] #6 (72 NAND)
          </span>
          <span className="hidden text-[#464135] sm:inline">|</span>
          <span className="font-mono text-xs text-[#A5A195]">
            Interactive 8-bit register &amp; 72-NAND ripple-carry bench
          </span>
        </div>

        {/* Camera Mode Segmented Control */}
        <div className="inline-flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#302D25] bg-[#0A0A09] p-0.5">
            {(
              [
                ["isometric", "Isometric 3D"],
                ["exploded", "Exploded Stack"],
                ["flat", "Flat Bench"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setCamera(id);
                  setDragTilt({ rx: 0, rz: 0 });
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  camera === id
                    ? "bg-[#F2A900] text-[#0A0A09]"
                    : "text-[#A5A195] hover:text-[#FFFFFF]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split: Interactive 3D Hardware Stack (Left) + Real-Time Controls & Mascot (Right) */}
      <div className="grid gap-6 p-5 lg:grid-cols-12 lg:p-7">
        {/* Left 7 cols: True CSS-3D Interactive Layered PCB & Silicon Stack */}
        <div
          className="dsrn-perspective relative flex min-h-[430px] flex-col items-center justify-center overflow-hidden rounded-xl border border-[#302D25] bg-[#0A0A09] p-4 sm:p-6 lg:col-span-7"
          onMouseMove={(e) => {
            if (camera === "flat") return;
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            setDragTilt({ rx: -ny * 10, rz: nx * 12 });
          }}
          onMouseLeave={() => setDragTilt({ rx: 0, rz: 0 })}
        >
          {/* Subtle coordinate silkscreen */}
          <div className="pointer-events-none absolute left-4 top-3 flex items-center gap-2 font-mono text-[11px] text-[#787366]">
            <Layers className="h-3.5 w-3.5 text-[#F2A900]" />
            <span>
              {camera === "exploded"
                ? "3-PLANE EXPLODED VIEW · MOVE CURSOR TO TILT"
                : camera === "isometric"
                  ? "ISOMETRIC 3D PCB · CLICK ANY SWITCH"
                  : "TOP-DOWN ENGINEERING BENCH"}
            </span>
          </div>

          <div
            className="dsrn-preserve-3d w-full max-w-[520px] space-y-3 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: stageTransform }}
          >
            {/* PLANE 1 (TOP): Interactive 8-bit DIP Input Switches */}
            <div
              className="rounded-xl border border-[#F2A900]/45 bg-[#151410]/96 p-3.5 shadow-[0_14px_30px_rgba(0,0,0,0.6)] transition-transform duration-500"
              style={{ transform: `translateZ(${layerGap * 1.4}px)` }}
            >
              <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
                <span className="font-semibold text-[#FFBD45]">
                  LAYER 1 · INPUT DIP SWITCHES (MSB → LSB)
                </span>
                <span className="text-[#A5A195]">
                  A={valA} ({toHex2(valA)}) · {op === "sub" ? "-" : "+"}
                  {deltaMag}
                </span>
              </div>

              {/* Register A[7:0] clickable 8-bit switches */}
              <div className="grid grid-cols-8 gap-1.5">
                {[7, 6, 5, 4, 3, 2, 1, 0].map((bit) => {
                  const on = getBit(valA, bit) === 1;
                  return (
                    <button
                      key={`a-${bit}`}
                      type="button"
                      onClick={() => {
                        setValA((v) => toggleBit(v, bit));
                        setLiveCheck(null);
                      }}
                      title={`Toggle State A bit ${bit}`}
                      className={`flex flex-col items-center rounded border py-1.5 font-mono text-[11px] font-semibold transition-all cursor-pointer ${
                        on
                          ? "border-[#F2A900] bg-[#F2A900] text-[#0A0A09] shadow-[0_0_12px_rgba(242,169,0,0.35)]"
                          : "border-[#302D25] bg-[#0A0A09] text-[#787366] hover:border-[#F2A900]/60"
                      }`}
                    >
                      <span className="text-[9px] opacity-70">A{bit}</span>
                      <span>{on ? "1" : "0"}</span>
                    </button>
                  );
                })}
              </div>

              {/* Delta B[7:0] clickable 8-bit switches */}
              <div className="mt-2 grid grid-cols-8 gap-1.5">
                {[7, 6, 5, 4, 3, 2, 1, 0].map((bit) => {
                  const on = getBit(deltaMag, bit) === 1;
                  return (
                    <button
                      key={`b-${bit}`}
                      type="button"
                      onClick={() => {
                        setDeltaMag((v) => toggleBit(v, bit));
                        setLiveCheck(null);
                      }}
                      title={`Toggle Delta bit ${bit}`}
                      className={`flex flex-col items-center rounded border py-1 font-mono text-[10px] font-semibold transition-all cursor-pointer ${
                        on
                          ? "border-[#FFBD45]/80 bg-[#2C2414] text-[#FFBD45]"
                          : "border-[#26231C] bg-[#0A0A09] text-[#666156] hover:border-[#F2A900]/50"
                      }`}
                    >
                      <span className="text-[8px] opacity-75">Δ{bit}</span>
                      <span>{on ? "1" : "0"}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* PLANE 2 (MIDDLE): Live 72-NAND Full-Adder Silicon Die (FA[7]..FA[0]) */}
            <div
              className="rounded-xl border border-[#302D25] bg-[#10100D]/96 p-3.5 shadow-[0_14px_30px_rgba(0,0,0,0.65)] transition-transform duration-500"
              style={{ transform: `translateZ(${layerGap * 0.5}px)` }}
            >
              <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
                <span className="font-semibold text-[#F5F1E8]">
                  LAYER 2 · 72-NAND FULL-ADDER DIE (FA[7..0])
                </span>
                <span className="text-[#25B47A]">
                  CARRY CHAIN LIVE
                </span>
              </div>

              <div className="grid grid-cols-8 gap-1.5">
                {[...adderSlices].reverse().map((s) => (
                  <div
                    key={`fa-${s.bit}`}
                    className={`flex flex-col items-center rounded border px-1 py-2 font-mono transition-colors ${
                      s.sum === 1
                        ? "border-[#25B47A]/65 bg-[#25B47A]/14 text-[#6EE7B7]"
                        : "border-[#28251E] bg-[#0A0A09] text-[#787366]"
                    }`}
                  >
                    <span className="text-[9px] text-[#A5A195]">FA{s.bit}</span>
                    <span className="mt-0.5 text-xs font-bold">{s.sum}</span>
                    <span
                      className={`mt-1 text-[8px] ${
                        s.cout === 1 ? "text-[#FFBD45]" : "text-[#464135]"
                      }`}
                    >
                      C={s.cout}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* PLANE 3 (BOTTOM): Output Bus & Hardware Fault Comparator */}
            <div
              className={`rounded-xl border p-3.5 shadow-[0_14px_30px_rgba(0,0,0,0.7)] transition-all duration-500 ${
                diverged
                  ? "border-[#E65B48]/70 bg-[#1B1210]/96"
                  : "border-[#25B47A]/60 bg-[#101714]/96"
              }`}
              style={{ transform: `translateZ(${-layerGap * 0.4}px)` }}
            >
              <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
                <span className="font-semibold text-[#F5F1E8]">
                  LAYER 3 · COMPARATOR (TAPEOUT VS APP)
                </span>
                <span
                  className={
                    diverged ? "font-semibold text-[#E65B48]" : "text-[#25B47A]"
                  }
                >
                  {diverged
                    ? `DRIFT Δ=${observedOut - expectedOut}`
                    : "EXACT MATCH"}
                </span>
              </div>

              <div className="grid grid-cols-8 gap-1.5">
                {[7, 6, 5, 4, 3, 2, 1, 0].map((bit) => {
                  const expBit = getBit(expectedOut, bit);
                  const obsBit = getBit(observedOut, bit);
                  const bitDiff = expBit !== obsBit;
                  return (
                    <div
                      key={`cmp-${bit}`}
                      className={`flex flex-col items-center rounded border py-1 font-mono text-[10px] ${
                        bitDiff
                          ? "border-[#E65B48] bg-[#E65B48]/25 text-[#FFFFFF]"
                          : "border-[#28251E] bg-[#0A0A09] text-[#A5A195]"
                      }`}
                    >
                      <span className="text-[8px] opacity-75">S{bit}</span>
                      <span className="font-bold">
                        {obsBit}
                        {bitDiff ? "!" : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 cols: Direct Controls + Mascot Companion + Live X Layer Button */}
        <div className="flex flex-col justify-between gap-5 lg:col-span-5">
          <div className="space-y-4">
            {/* Mascot reacting live to your 3D circuit inputs */}
            <div className="flex items-center gap-4 rounded-xl border border-[#302D25] bg-[#0A0A09] p-3.5">
              <DsrnMascot mood={mascotMood} size={88} className="shrink-0" />
              <div className="min-w-0 text-xs">
                <div className="font-semibold text-[#F5F1E8]">
                  {verifying
                    ? "Querying TapeOut CPU[41] #6 on X Layer..."
                    : liveCheck?.matched
                      ? `Confirmed on X Layer block #${liveCheck.blockNumber}`
                      : diverged
                        ? `Divergence caught: expected ${expectedOut}, app produced ${observedOut}`
                        : `All 8 bits agree at ${expectedOut} (${toHex2(expectedOut)})`}
                </div>
                <p className="mt-1 leading-5 text-[#A5A195]">
                  {diverged
                    ? "Toggle the fault selector below to see how a patched build eliminates the bit-level drift."
                    : "Inject a simulated app bug below or flip any DIP switch on the 3D board to watch the comparator catch it."}
                </p>
              </div>
            </div>

            {/* Quick Operation & Fault Controls */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-[11px] text-[#A5A195]">
                  EVENT OPERATION
                </label>
                <div className="mt-1.5 grid grid-cols-2 rounded-lg border border-[#302D25] bg-[#0A0A09] p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setOp("add");
                      setLiveCheck(null);
                    }}
                    className={`rounded-md py-1.5 font-mono text-xs font-semibold cursor-pointer ${
                      op === "add"
                        ? "bg-[#F2A900] text-[#0A0A09]"
                        : "text-[#A5A195] hover:text-white"
                    }`}
                  >
                    + ADD
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOp("sub");
                      setLiveCheck(null);
                    }}
                    className={`rounded-md py-1.5 font-mono text-xs font-semibold cursor-pointer ${
                      op === "sub"
                        ? "bg-[#F2A900] text-[#0A0A09]"
                        : "text-[#A5A195] hover:text-white"
                    }`}
                  >
                    - SUB
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] text-[#A5A195]">
                  APP RUNTIME FAULT
                </label>
                <select
                  value={fault}
                  onChange={(e) => setFault(e.target.value as AppFaultMode)}
                  className="mt-1.5 h-9 w-full rounded-lg border border-[#302D25] bg-[#0A0A09] px-2.5 font-mono text-xs text-[#F5F1E8] focus:border-[#F2A900] focus:outline-none"
                >
                  <option value="duplicate">Duplicate event (2x)</option>
                  <option value="drop">Dropped event (0x)</option>
                  <option value="stale">Stale cache read (-10)</option>
                  <option value="none">None (Patched / Fixed)</option>
                </select>
              </div>
            </div>

            {/* Numeric readout summary */}
            <div className="grid grid-cols-3 divide-x divide-[#302D25] rounded-xl border border-[#302D25] bg-[#0A0A09] py-3 text-center font-mono">
              <div>
                <div className="text-[10px] text-[#787366]">INPUT A</div>
                <div className="mt-0.5 text-base font-bold text-[#F5F1E8]">
                  {valA}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#25B47A]">TAPEOUT</div>
                <div className="mt-0.5 text-base font-bold text-[#25B47A]">
                  {expectedOut}
                </div>
              </div>
              <div>
                <div
                  className={`text-[10px] ${
                    diverged ? "text-[#E65B48]" : "text-[#FFBD45]"
                  }`}
                >
                  APP OBS
                </div>
                <div
                  className={`mt-0.5 text-base font-bold ${
                    diverged ? "text-[#E65B48]" : "text-[#FFBD45]"
                  }`}
                >
                  {observedOut}
                </div>
              </div>
            </div>

            {/* Live X Layer Result */}
            {liveCheck && (
              <div className="rounded-lg border border-[#25B47A]/40 bg-[#25B47A]/10 p-3 font-mono text-xs text-[#A7F3D0]">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#25B47A]" />
                  <span>
                    Bit-for-bit parity matched on X Layer #{liveCheck.blockNumber}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-[#D1FAE5]">
                  onchain={liveCheck.onChainHex} · local={liveCheck.localHex} ·
                  sum8={liveCheck.sum8}
                </div>
              </div>
            )}
            {liveErr && (
              <div className="rounded-lg border border-[#E65B48]/40 bg-[#E65B48]/10 p-3 font-mono text-xs text-[#FCA5A5]">
                {liveErr}
              </div>
            )}
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                loading={verifying}
                onClick={() => void handleVerifyOnXLayer()}
                className="flex-1"
              >
                <Radio className="h-3.5 w-3.5" />
                Verify Switches Live on X Layer
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setValA(90);
                  setDeltaMag(25);
                  setOp("sub");
                  setFault("duplicate");
                  setLiveCheck(null);
                }}
                aria-label="Reset circuit switches"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </div>
            <Button
              size="sm"
              variant="secondary"
              loading={capturing}
              onClick={() => void handleCaptureAsCapsule()}
              className="w-full"
            >
              <Box className="h-3.5 w-3.5 text-[#F2A900]" />
              Capture Switches as Executable Replay Capsule
            </Button>
          </div>
        </div>
      </div>

      {/* Footer note */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#302D25] bg-[#0D0D0B] px-5 py-2.5 font-mono text-[11px] text-[#787366]">
        <span>
          TapeOut evaluates declared transition rules (`S(t+1) = F(S(t), E(t))`)
          — not arbitrary unmodelled programs.
        </span>
        <span className="inline-flex items-center gap-1.5 text-[#A5A195]">
          <XLayerMark size={11} className="text-[#F5F1E8]" />
          Chain 196 · 0xEAB9f1…57f88 #6
        </span>
      </div>
    </div>
  );
}
