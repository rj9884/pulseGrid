"use client";

import { useState, useEffect, useCallback } from "react";
import { Play, CheckCircle2, AlertTriangle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type ScenarioKey = "healthy" | "degraded" | "outage";

interface ProbeScenario {
  key: ScenarioKey;
  label: string;
  endpoint: string;
  method: string;
  statusCode: number;
  statusLabel: string;
  totalMs: number;
  dnsMs: number;
  connectMs: number;
  tlsMs: number;
  ttfbMs: number;
  summary: string;
  history: Array<"up" | "degraded" | "down">;
}

const SCENARIOS: Record<ScenarioKey, ProbeScenario> = {
  healthy: {
    key: "healthy",
    label: "Healthy edge",
    endpoint: "https://api.pulsegrid.dev/v1/health",
    method: "GET",
    statusCode: 200,
    statusLabel: "Operational",
    totalMs: 42,
    dnsMs: 4,
    connectMs: 9,
    tlsMs: 14,
    ttfbMs: 15,
    summary: "All network phases within SLA target",
    history: [
      "up", "up", "up", "up", "up", "up", "up", "up",
      "up", "up", "up", "up", "up", "up", "up", "up",
      "up", "up", "up", "up", "up", "up", "up", "up",
      "up", "up", "up", "up",
    ],
  },
  degraded: {
    key: "degraded",
    label: "TLS bottleneck",
    endpoint: "https://checkout.acme.io/authorize",
    method: "POST",
    statusCode: 200,
    statusLabel: "Slow response",
    totalMs: 1184,
    dnsMs: 16,
    connectMs: 48,
    tlsMs: 812,
    ttfbMs: 308,
    summary: "TLS handshake exceeded 800ms warning threshold",
    history: [
      "up", "up", "up", "up", "up", "up", "up", "up",
      "up", "up", "up", "up", "up", "up", "up", "up",
      "up", "up", "up", "up", "up", "up", "degraded", "degraded",
      "up", "degraded", "degraded", "degraded",
    ],
  },
  outage: {
    key: "outage",
    label: "Gateway outage",
    endpoint: "https://ingest.edge.net/stream",
    method: "GET",
    statusCode: 502,
    statusLabel: "Incident open",
    totalMs: 2410,
    dnsMs: 7,
    connectMs: 21,
    tlsMs: 34,
    ttfbMs: 2348,
    summary: "Consecutive failure threshold reached, webhook alert sent",
    history: [
      "up", "up", "up", "up", "up", "up", "up", "up",
      "up", "up", "up", "up", "up", "up", "up", "up",
      "up", "up", "up", "up", "up", "up", "up", "degraded",
      "down", "down", "down", "down",
    ],
  },
};

const SCENARIO_ORDER: ScenarioKey[] = ["healthy", "degraded", "outage"];

export function ProbeWorkbench() {
  const [selectedKey, setSelectedKey] = useState<ScenarioKey>("healthy");
  const [activePhase, setActivePhase] = useState<number>(4);
  const [isTracing, setIsTracing] = useState(false);
  const [tickHistory, setTickHistory] = useState<Array<"up" | "degraded" | "down">>(
    SCENARIOS.healthy.history
  );
  const [traceCount, setTraceCount] = useState(0);

  const scenario = SCENARIOS[selectedKey];

  const handleSelectScenario = (key: ScenarioKey) => {
    setSelectedKey(key);
    setTickHistory(SCENARIOS[key].history);
    setActivePhase(4);
    setIsTracing(false);
  };

  const runTrace = useCallback(() => {
    setIsTracing(true);
    setActivePhase(0);
  }, []);

  useEffect(() => {
    if (!isTracing) return;

    if (activePhase < 4) {
      const timer = window.setTimeout(() => {
        setActivePhase((prev) => prev + 1);
      }, 170);
      return () => window.clearTimeout(timer);
    }

    const doneTimer = window.setTimeout(() => {
      setIsTracing(false);
      setTraceCount((c) => c + 1);
      const nextTick =
        selectedKey === "healthy" ? "up" : selectedKey === "degraded" ? "degraded" : "down";
      setTickHistory((prev) => [...prev.slice(1), nextTick]);
    }, 180);

    return () => window.clearTimeout(doneTimer);
  }, [isTracing, activePhase, selectedKey]);

  const phases = [
    {
      name: "DNS lookup",
      ms: scenario.dnsMs,
      color: "bg-sky-400",
      offsetPct: 0,
      widthPct: Math.max(4, (scenario.dnsMs / scenario.totalMs) * 100),
    },
    {
      name: "TCP connect",
      ms: scenario.connectMs,
      color: "bg-indigo-400",
      offsetPct: (scenario.dnsMs / scenario.totalMs) * 100,
      widthPct: Math.max(5, (scenario.connectMs / scenario.totalMs) * 100),
    },
    {
      name: "TLS handshake",
      ms: scenario.tlsMs,
      color: selectedKey === "degraded" ? "bg-amber-400" : "bg-teal-300",
      offsetPct: ((scenario.dnsMs + scenario.connectMs) / scenario.totalMs) * 100,
      widthPct: Math.max(6, (scenario.tlsMs / scenario.totalMs) * 100),
    },
    {
      name: "Time to first byte",
      ms: scenario.ttfbMs,
      color: selectedKey === "outage" ? "bg-red-400" : "bg-brand-primary",
      offsetPct:
        ((scenario.dnsMs + scenario.connectMs + scenario.tlsMs) / scenario.totalMs) * 100,
      widthPct: Math.max(6, (scenario.ttfbMs / scenario.totalMs) * 100),
    },
  ];

  return (
    <div className="w-full rounded-2xl border border-border-default bg-surface-base/95 backdrop-blur-md panel-sheen shadow-[0_32px_80px_-24px_rgba(0,0,0,0.9)] overflow-hidden text-left">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-border-subtle px-4 sm:px-6 py-3.5 bg-surface-card/70">
        <div
          role="tablist"
          aria-label="Probe telemetry scenarios"
          className="inline-flex flex-wrap items-center rounded-lg border border-border-subtle bg-canvas p-1 gap-1 self-start"
        >
          {SCENARIO_ORDER.map((key) => {
            const item = SCENARIOS[key];
            const isSelected = selectedKey === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectScenario(key)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-[13px] font-medium transition-[background-color,color] duration-150 cursor-pointer",
                  isSelected
                    ? "bg-surface-elevated text-text-primary"
                    : "text-text-muted hover:text-text-primary"
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-4">
          <span className="font-mono text-[13px] text-text-secondary truncate max-w-[240px] sm:max-w-none">
            {scenario.method} {scenario.endpoint}
          </span>
          <button
            type="button"
            onClick={runTrace}
            disabled={isTracing}
            className="inline-flex items-center gap-2 rounded-lg border border-border-default bg-surface-card px-3.5 py-1.5 text-[13px] font-medium text-text-primary hover:border-border-hover hover:bg-surface-hover disabled:opacity-60 transition-[background-color,border-color] duration-150 cursor-pointer shrink-0"
          >
            <Play className="h-3.5 w-3.5 text-brand-primary" />
            <span>{isTracing ? "Tracing..." : "Run trace"}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border-subtle">
        <div className="lg:col-span-4 p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[13px] font-medium">
              {selectedKey === "healthy" && (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span className="text-emerald-400">{scenario.statusLabel}</span>
                </>
              )}
              {selectedKey === "degraded" && (
                <>
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  <span className="text-amber-400">{scenario.statusLabel}</span>
                </>
              )}
              {selectedKey === "outage" && (
                <>
                  <AlertCircle className="h-4 w-4 text-red-400" />
                  <span className="text-red-400">{scenario.statusLabel}</span>
                </>
              )}
              <span className="text-text-muted font-mono">HTTP {scenario.statusCode}</span>
            </div>

            <div className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-text-primary tabular-nums">
              {scenario.totalMs} ms
            </div>

            <p className="text-[14px] text-text-muted leading-relaxed">
              {scenario.summary}
            </p>
          </div>

          <div className="space-y-2 pt-3 border-t border-border-subtle">
            <div className="flex items-center justify-between text-[13px] text-text-muted">
              <span>Recent 28 ticks</span>
              <span className="font-mono tabular-nums text-text-secondary">
                {traceCount > 0 ? `+${traceCount} traced` : "60s cadence"}
              </span>
            </div>
            <div className="flex items-center gap-[3px] h-5" aria-hidden="true">
              {tickHistory.map((tick, idx) => (
                <span
                  key={idx}
                  className={cn(
                    "h-full flex-1 rounded-[2px] transition-colors duration-150",
                    tick === "up" && "bg-emerald-500/85",
                    tick === "degraded" && "bg-amber-500/90",
                    tick === "down" && "bg-red-500/90"
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between text-[13px] text-text-muted">
            <span className="font-medium text-text-secondary">Roundtrip phase waterfall</span>
            <span className="font-mono tabular-nums">0 ms to {scenario.totalMs} ms</span>
          </div>

          <div className="space-y-3.5">
            {phases.map((phase, idx) => {
              const visible = idx < activePhase;
              return (
                <div key={phase.name} className="grid grid-cols-12 items-center gap-3">
                  <div className="col-span-4 sm:col-span-3 text-[13px] text-text-secondary truncate">
                    {phase.name}
                  </div>
                  <div className="col-span-6 sm:col-span-7 relative h-6 rounded bg-canvas border border-border-subtle overflow-hidden">
                    <div
                      className={cn(
                        "absolute top-1 bottom-1 rounded-sm transition-[width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        phase.color,
                        visible ? "opacity-95" : "opacity-15"
                      )}
                      style={{
                        left: `${Math.min(phase.offsetPct, 94)}%`,
                        width: visible ? `${Math.min(phase.widthPct, 100 - phase.offsetPct)}%` : "0%",
                      }}
                    />
                  </div>
                  <div className="col-span-2 text-right font-mono text-[13px] font-medium text-text-primary tabular-nums">
                    {visible ? `${phase.ms}ms` : "..."}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-[13px] text-text-muted font-mono">
            <span>event: check_completed ({scenario.statusCode})</span>
            <span className="text-text-accent tabular-nums">stream latency &lt; 2ms</span>
          </div>
        </div>
      </div>
    </div>
  );
}
