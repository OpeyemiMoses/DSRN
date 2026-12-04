"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Play,
  Terminal,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CopyButton,
  ErrorBanner,
  Tabs,
  truncateHex,
} from "@/components/ui";
import { useStudio } from "@/lib/store";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";

type StackId = "node" | "nextjs" | "python" | "go" | "github-actions";

export function StackSetupGenerator() {
  const router = useRouter();
  const { saveCapsule } = useStudio();

  const [stack, setStack] = useState<StackId>("node");
  const [domain, setDomain] = useState("billing-api");
  const [origin, setOrigin] = useState("http://localhost:3142");
  const [testing, setTesting] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{
    capsule: ReplayCapsuleV1;
    capsuleIdBytes32: `0x${string}`;
    replayUrl: string;
    blockNumber: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const cleanDomain = domain.trim().replace(/[^a-zA-Z0-9._-]/g, "-") || "my-service";
  const ingestUrl = `${origin}/api/ingest`;

  const snippets: Record<StackId, { title: string; lang: string; code: string }> = {
    node: {
      title: "src/routes/checkout.ts — Node.js / Express Drop-In Middleware",
      lang: "typescript",
      code: `import { withDsrnCapture } from "@dsrn/sdk/middleware";

app.post("/checkout", async (req, res) => {
  const capture = await withDsrnCapture(
    {
      domain: "${cleanDomain}",
      name: "Checkout debit handler",
      initialState: { balance: req.body.startingBalance },
      assertions: [
        { id: "reserve", field: "balance", op: "gte", value: 20, description: "Balance >= 20" },
      ],
      ingestUrl: "${ingestUrl}", // Returns clickable /replay#capsule=... link
    },
    async ({ recordStep }) => {
      const observedAfter = await debitCustomer(req.body.userId, req.body.amount);
      recordStep({
        event_id: req.headers["x-request-id"]?.toString() ?? "tx-1",
        type: "checkout.debited",
        mutations: [{ field: "balance", delta: -req.body.amount }],
        observed: { balance: observedAfter },
      });
      return { balance: observedAfter };
    },
  );

  res.json({ ok: true, dsrnReplayUrl: capture.replayUrl });
});`,
    },
    nextjs: {
      title: "app/api/orders/route.ts — Next.js App Router Capture",
      lang: "typescript",
      code: `export async function POST(request: Request) {
  const { orderId, startBalance, charge, observedBalance } = await request.json();

  const dsrnRes = await fetch("${ingestUrl}", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      domain: "${cleanDomain}",
      name: \`Order \${orderId} settlement\`,
      initialState: { balance: startBalance },
      events: [
        {
          event_id: orderId,
          type: "order.settled",
          mutations: [{ field: "balance", delta: -charge }],
          observed: { balance: observedBalance },
        },
      ],
      assertions: [
        { id: "min-bal", field: "balance", op: "gte", value: 20, description: "Balance >= 20" },
      ],
    }),
  });

  const { replayUrl, divergence, manifestHash } = await dsrnRes.json();
  return Response.json({ replayUrl, divergence, manifestHash });
}`,
    },
    python: {
      title: "capture_bug.py — Python / FastAPI Capture Hook",
      lang: "python",
      code: `import httpx

def capture_dsrn_trace(start_balance: int, delta: int, observed_balance: int):
    payload = {
        "domain": "${cleanDomain}",
        "name": "FastAPI payment webhook trace",
        "initialState": {"balance": start_balance},
        "events": [
            {
                "event_id": "wh-1",
                "type": "webhook.debited",
                "mutations": [{"field": "balance", "delta": delta}],
                "observed": {"balance": observed_balance},
            }
        ],
        "assertions": [
            {"id": "floor", "field": "balance", "op": "gte", "value": 20, "description": "Balance >= 20"}
        ],
    }
    res = httpx.post("${ingestUrl}", json=payload, timeout=30.0)
    data = res.json()
    print("Executable Replay Link:", data["replayUrl"])
    return data`,
    },
    go: {
      title: "dsrn_capture.go — Go net/http Capture Client",
      lang: "go",
      code: `package dsrn

import (
	"bytes"
	"encoding/json"
	"net/http"
)

func CaptureTrace(startBal, delta, observedBal int) (map[string]any, error) {
	body, _ := json.Marshal(map[string]any{
		"domain":       "${cleanDomain}",
		"name":         "Go worker state transition",
		"initialState": map[string]int{"balance": startBal},
		"events": []map[string]any{{
			"event_id":  "job-1",
			"type":      "worker.debit",
			"mutations": []map[string]any{{"field": "balance", "delta": delta}},
			"observed":  map[string]int{"balance": observedBal},
		}},
	})
	resp, err := http.Post("${ingestUrl}", "application/json", bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	var out map[string]any
	return out, json.NewDecoder(resp.Body).Decode(&out)
}`,
    },
    "github-actions": {
      title: ".github/workflows/dsrn-regression.yml — CI/CD Regression Gate",
      lang: "yaml",
      code: `name: DSRN Deterministic Regression Gate
on: [pull_request]

jobs:
  dsrn-verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - run: npm ci

      # 1. Verify schema, canonical SHA-256 hash & X Layer provenance
      - name: Verify committed incident capsule
        run: npm run dsrn -- verify fixtures/${cleanDomain}-incident.capsule.json

      # 2. Fail PR if candidate build still diverges or fails state assertions
      - name: Run deterministic TapeOut regression check
        run: npm run dsrn -- regress fixtures/${cleanDomain}-incident.capsule.json --expect-clean`,
    },
  };

  const activeSnippet = snippets[stack];

  const handleTestLiveIngest = async () => {
    setTesting(true);
    setTestError(null);
    setTestResult(null);
    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          domain: cleanDomain,
          name: `${cleanDomain} integration smoke trace`,
          description: "Live integration test triggered from DSRN Drop-In Stack Setup.",
          initialState: { balance: 85 },
          events: [
            {
              event_id: "smoke-1",
              type: "debit.applied",
              mutations: [{ field: "balance", delta: -25 }],
              observed: { balance: 35 }, // simulated double-debit so user sees divergence caught!
            },
          ],
          assertions: [
            {
              id: "min-balance",
              field: "balance",
              op: "gte",
              value: 40,
              description: "Balance must stay >= 40",
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.capsule || !data.capsuleIdBytes32) {
        throw new Error(data.error || "Live ingest smoke test failed");
      }
      saveCapsule({
        capsule: data.capsule,
        capsuleIdBytes32: data.capsuleIdBytes32,
        source: "captured",
        savedAt: new Date().toISOString(),
      });
      setTestResult({
        capsule: data.capsule,
        capsuleIdBytes32: data.capsuleIdBytes32,
        replayUrl: data.replayUrl,
        blockNumber: String(data.tapeout?.blockNumber ?? ""),
      });
    } catch (err) {
      setTestError(err instanceof Error ? err.message : String(err));
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card className="p-6 sm:p-7">
      <div className="flex flex-col justify-between gap-5 border-b border-[#24221C] pb-6 lg:flex-row lg:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFBD45]">
            <Code2 className="h-3.5 w-3.5 text-[#F2A900]" />
            Drop-In Stack &amp; CI Setup Generator
          </div>
          <h3 className="mt-1.5 text-base font-semibold text-[#F5F1E8]">
            Wire DSRN into your backend or CI pipeline in 60 seconds
          </h3>
          <p className="mt-1.5 text-xs leading-5 text-[#A5A195]">
            Customize your service domain, copy tested integration code for your
            stack, or fire a real live smoke trace to{" "}
            <code className="font-mono text-[#FFBD45]">POST /api/ingest</code>{" "}
            right now.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-[#302D25] bg-[#0A0A09] px-2.5 py-1">
            <span className="font-mono text-[11px] text-[#8E897C]">domain:</span>
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              aria-label="Service domain name"
              className="w-32 bg-transparent font-mono text-xs text-[#FFBD45] focus:outline-none"
            />
          </div>
          <Button
            size="sm"
            onClick={() => void handleTestLiveIngest()}
            loading={testing}
          >
            <Play className="h-3.5 w-3.5" />
            Test Live Capture Now
          </Button>
        </div>
      </div>

      <Tabs<StackId>
        className="mt-6"
        value={stack}
        onChange={setStack}
        items={[
          { id: "node", label: "Node / Express" },
          { id: "nextjs", label: "Next.js API" },
          { id: "python", label: "Python FastAPI" },
          { id: "go", label: "Go net/http" },
          { id: "github-actions", label: "GitHub Actions CI" },
        ]}
      />

      <div className="mt-5 overflow-hidden rounded-xl border border-[#302D25] bg-[#0A0A09]">
        <div className="flex items-center justify-between gap-2 border-b border-[#24221C] bg-[#12120F] px-4 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <Terminal className="h-3.5 w-3.5 shrink-0 text-[#F2A900]" />
            <span className="truncate font-mono text-xs text-[#D4CFC4]">
              {activeSnippet.title}
            </span>
          </div>
          <CopyButton value={activeSnippet.code} label="Copy Code" />
        </div>
        <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-[#E6E1D6]">
          <code>{activeSnippet.code}</code>
        </pre>
      </div>

      {testError && (
        <div className="mt-4">
          <ErrorBanner title="Live capture smoke test failed" message={testError} />
        </div>
      )}

      {testResult && (
        <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[#25B47A]/40 bg-[#25B47A]/[0.07] p-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="success">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Live POST /api/ingest Verified
              </Badge>
              <span className="font-mono text-xs text-[#A5A195]">
                Block #{testResult.blockNumber} · SHA-256{" "}
                {truncateHex(testResult.capsule.integrity.manifest_hash, 10, 6)}
              </span>
            </div>
            <p className="font-mono text-xs text-[#D4CFC4]">
              Captured {testResult.capsule.capsule_id} for domain &ldquo;
              {cleanDomain}&rdquo;
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <CopyButton value={testResult.replayUrl} label="Copy Link" />
            <Button
              size="sm"
              onClick={() =>
                router.push(
                  `/replay?capsule=${encodeURIComponent(testResult.capsule.capsule_id)}`,
                )
              }
            >
              Inspect Replay
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
