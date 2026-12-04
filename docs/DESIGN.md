---
name: DSRN — ENIG Silicon & Oscilloscope Lab
colors:
  canvas: "#070a0d"
  surface: "#0d1217"
  surface-elevated: "#131b22"
  surface-inset: "#090d11"
  outline-subtle: "#1e2832"
  outline-strong: "#2f3e4d"
  copper-primary: "#d4a359"
  copper-bright: "#e6ba73"
  copper-deep: "#8a6327"
  signal-emerald: "#10d996"
  signal-cyan: "#22d3ee"
  fault-crimson: "#f43f5e"
  warning-amber: "#f59e0b"
  ink-primary: "#eef2f5"
  ink-secondary: "#98a6b3"
  ink-muted: "#647482"
typography:
  display-hero:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "clamp(3rem, 6.4vw, 5.5rem)"
    fontWeight: "700"
    lineHeight: "1.02"
    letterSpacing: "-0.035em"
  section-heading:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "clamp(1.75rem, 3vw, 2.5rem)"
    fontWeight: "600"
    lineHeight: "1.15"
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "15px"
    fontWeight: "400"
    lineHeight: "1.65"
  instrument-mono:
    fontFamily: "JetBrains Mono"
    fontSize: "13px"
    fontVariantNumeric: "tabular-nums"
---

# DSRN Design System — ENIG Silicon & Oscilloscope Lab

## 1. Visual Philosophy (Zero Generic AI SaaS)

DSRN is deterministic developer infrastructure backed by real logic circuits (TapeOut) and immutable onchain commitments (X Layer). Its interface must look and feel like a precision hardware workbench — inspired by **matte-black FR-4 printed circuit boards**, **ENIG gold-plated copper traces**, **silicon die photolithography**, and **Saleae / Tektronix logic analyzers** — never like a generic purple-glow crypto landing page.

## 2. Authentic Material Palette

- **Matte Solder-Mask Obsidian (`#070A0D`):** Primary canvas. Deep cool graphite-black resembling matte black PCB solder mask.
- **Anodized Instrument Panel (`#0D1217` / `#131B22`):** Secondary panels, oscilloscope bezels, and interactive code sheets.
- **ENIG Gold & Copper Trace (`#D4A359` / `#E6BA73`):** Primary brand accent for active traces, hover sweeps, copper bus lines, via rings, and focus rings.
- **Logic-High Phosphor Emerald (`#10D996`):** Active verified signals, matching circuit parity, live X Layer block telemetry, and passing assertions.
- **Fault Crimson (`#F43F5E`):** Exact divergence clock beat, mismatched state values, failed invariants, and tampered hashes.
- **Warning Amber (`#F59E0B`):** Reconstructed data classifications and network-switch notices.
- **Silkscreen Ink (`#EEF2F5` / `#98A6B3` / `#647482`):** Crisp high-contrast component silkscreen typography meeting WCAG AA contrast.

## 3. Typography & Copy Discipline

- **Two font families only:** `Plus Jakarta Sans` for display headlines and body prose, `JetBrains Mono` (`tabular-nums`) strictly for hashes, hex bit-vectors, circuit pins, waveforms, CLI commands, and code.
- **No pre-heading eyebrows or decorative chips:** Sections open directly with their `<h1>` or `<h2>` in clean sentence case.
- **Direct engineering language:** Every label names what it does without hype adjectives or em-dash clutter.

## 4. Layout Rhythm & Diversity (No Boxy Card Cages)

- **Hero:** Monumental centered display headline bleeding seamlessly to `y = 0` over a custom matte-black PCB macro photograph, rising directly above a wide, live interactive **8-Bit Circuit & Logic Analyzer Workbench** where visitors toggle real incident waveforms or circuit bits immediately.
- **Editorial Splits & Hairline Bands:** Below the fold, alternate between full-width hairline-divided bands, an asymmetric silicon-die editorial section, a copper-bus horizontal execution trace (`Capture → Package → Replay → Compare → Verify → Reuse`), and a split SDK/CLI workbench — avoiding repetitive 3- or 4-column card grids.
- **Buttons:** Primary actions start in crisp Silkscreen White (`#EEF2F5`, dark `#070A0D` text) and sweep **ENIG Gold (`#D4A359`)** cleanly from left to right on hover (`200ms cubic-bezier(0.22, 1, 0.36, 1)`). Secondary controls remain transparent with precision `1px` solder-mask borders. Paired actions always stay cleanly side-by-side (`flex-nowrap` on desktop).
