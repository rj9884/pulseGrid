"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const PIPELINE_STAGES = [
  {
    id: "scheduler",
    title: "Scheduler tick",
    summary:
      "Polls due endpoints every second without lock contention across thousands of monitors.",
    detail: "Selects only active targets whose next scheduled check timestamp has elapsed.",
  },
  {
    id: "workers",
    title: "Isolated workers",
    summary:
      "Dispatches concurrent HTTP probes on independent transports so slow targets never block fast ones.",
    detail: "Captures exact httptrace timestamps for DNS, TCP dial, TLS handshake, and TTFB.",
  },
  {
    id: "pubsub",
    title: "Event distribution",
    summary:
      "Publishes every completed check result and state change through Redis channels instantaneously.",
    detail: "Decouples high-throughput probing from connected dashboard clients.",
  },
  {
    id: "sse",
    title: "Browser SSE stream",
    summary:
      "Streams live updates directly into your browser without polling loops or stale caches.",
    detail: "Automatically reconnects and reconciles missed state transitions.",
  },
  {
    id: "alerts",
    title: "Flap-filtered alerts",
    summary:
      "Triggers webhook dispatches with exponential retry backoff only after sustained failures.",
    detail: "Eliminates pager fatigue from single-packet drops or brief edge blips.",
  },
];

const FLAP_SEQUENCE = [
  { label: "09:00", up: true },
  { label: "09:01", up: true },
  { label: "09:02", up: false },
  { label: "09:03", up: true },
  { label: "09:04", up: false },
  { label: "09:05", up: false },
  { label: "09:06", up: false },
  { label: "09:07", up: true },
];

function evaluateSequence(threshold: 1 | 2 | 3) {
  let consecutiveFailures = 0;
  let incidentOpen = false;
  return FLAP_SEQUENCE.map((step) => {
    if (step.up) {
      const resolved = incidentOpen;
      consecutiveFailures = 0;
      incidentOpen = false;
      return { ...step, state: resolved ? ("resolved" as const) : ("ok" as const) };
    }
    consecutiveFailures += 1;
    if (consecutiveFailures >= threshold) {
      const openedNow = !incidentOpen;
      incidentOpen = true;
      return { ...step, state: openedNow ? ("alert" as const) : ("down" as const) };
    }
    return { ...step, state: "absorbed" as const };
  });
}

export function ArchitectureAnatomy() {
  const [threshold, setThreshold] = useState<1 | 2 | 3>(2);
  const [activeStageId, setActiveStageId] = useState<string>("workers");

  const evaluated = evaluateSequence(threshold);
  const activeStage = PIPELINE_STAGES.find((s) => s.id === activeStageId) ?? PIPELINE_STAGES[1];

  return (
    <div className="space-y-24">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start pt-16 border-t border-border-subtle">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-text-primary leading-tight">
            Built for zero-blindspot network diagnosis
          </h2>
          <p className="text-[15px] text-text-secondary leading-relaxed max-w-[54ch]">
            Every check isolates DNS resolution, TCP connection, TLS negotiation, and server first-byte timing. When latency climbs, you immediately see whether the delay sits in routing, certificates, or upstream compute.
          </p>
          <p className="text-[15px] text-text-muted leading-relaxed max-w-[54ch]">
            Transient packet drops happen on healthy networks. Consecutive failure thresholds absorb isolated hiccups and open incidents only when an outage persists.
          </p>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-border-default bg-surface-base p-5 sm:p-6 panel-sheen space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border-subtle">
            <div>
              <div className="text-[15px] font-semibold text-text-primary">
                Flapping suppression simulator
              </div>
              <div className="text-[13px] text-text-muted">
                Adjust consecutive failure threshold to see when an alert fires
              </div>
            </div>

            <div
              role="radiogroup"
              aria-label="Consecutive failure threshold"
              className="inline-flex rounded-lg border border-border-subtle bg-canvas p-1 gap-1 self-start"
            >
              {([1, 2, 3] as const).map((val) => (
                <button
                  key={val}
                  type="button"
                  role="radio"
                  aria-checked={threshold === val}
                  onClick={() => setThreshold(val)}
                  className={cn(
                    "rounded-md px-3 py-1 text-[13px] font-medium tabular-nums transition-[background-color,color] duration-150 cursor-pointer",
                    threshold === val
                      ? "bg-surface-elevated text-text-primary"
                      : "text-text-muted hover:text-text-primary"
                  )}
                >
                  {val} {val === 1 ? "fail" : "fails"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2">
            {evaluated.map((item) => (
              <div
                key={item.label}
                className={cn(
                  "rounded-lg border px-2 py-2.5 text-center transition-[border-color,background-color] duration-150",
                  item.state === "ok" && "border-border-subtle bg-canvas",
                  item.state === "absorbed" && "border-amber-500/35 bg-amber-500/10",
                  item.state === "alert" && "border-red-500/60 bg-red-500/15",
                  item.state === "down" && "border-red-500/30 bg-red-500/10",
                  item.state === "resolved" && "border-emerald-500/45 bg-emerald-500/10"
                )}
              >
                <div className="font-mono text-[12px] text-text-muted tabular-nums">
                  {item.label}
                </div>
                <div
                  className={cn(
                    "mt-1.5 text-[12px] font-semibold leading-tight",
                    item.state === "ok" && "text-emerald-400",
                    item.state === "absorbed" && "text-amber-300",
                    item.state === "alert" && "text-red-400",
                    item.state === "down" && "text-red-300",
                    item.state === "resolved" && "text-brand-primary"
                  )}
                >
                  {item.state === "ok" && "200 OK"}
                  {item.state === "absorbed" && "Held"}
                  {item.state === "alert" && "Alerted"}
                  {item.state === "down" && "Down"}
                  {item.state === "resolved" && "Restored"}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-text-muted pt-1">
            <span>
              {threshold === 1
                ? "Immediate alert on 09:02 blip, causing noisy false positive"
                : `09:02 hiccup absorbed silently; incident opens only on sustained ${threshold}-check outage`}
            </span>
            <span className="font-mono text-text-primary tabular-nums">
              {evaluated.filter((e) => e.state === "alert").length} webhook{" "}
              {evaluated.filter((e) => e.state === "alert").length === 1 ? "dispatch" : "dispatches"}
            </span>
          </div>
        </div>
      </section>

      <section className="pt-16 border-t border-border-subtle space-y-8">
        <div className="max-w-2xl space-y-3">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-text-primary">
            From probe execution to live incident stream
          </h2>
          <p className="text-[15px] text-text-muted leading-relaxed">
            Select any stage in the pipeline to inspect how PulseGrid keeps checks concurrent and dashboards instant.
          </p>
        </div>

        <div className="rounded-2xl border border-border-default bg-surface-base panel-sheen overflow-hidden">
          <div
            role="tablist"
            aria-label="Probing architecture pipeline"
            className="grid grid-cols-2 sm:grid-cols-5 border-b border-border-subtle divide-y sm:divide-y-0 sm:divide-x divide-border-subtle"
          >
            {PIPELINE_STAGES.map((stage) => {
              const active = stage.id === activeStage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveStageId(stage.id)}
                  className={cn(
                    "px-4 py-4 text-left transition-[background-color,color] duration-150 cursor-pointer",
                    active ? "bg-surface-card" : "bg-surface-base hover:bg-surface-card/50"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full transition-colors",
                        active ? "bg-brand-primary" : "bg-border-prominent"
                      )}
                    />
                    <span
                      className={cn(
                        "text-[14px] font-semibold",
                        active ? "text-text-primary" : "text-text-muted"
                      )}
                    >
                      {stage.title}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-2">
              <h3 className="text-lg font-semibold text-text-primary">
                {activeStage.title}
              </h3>
              <p className="text-[15px] text-text-secondary leading-relaxed">
                {activeStage.summary}
              </p>
            </div>
            <div className="md:col-span-5 rounded-xl border border-border-subtle bg-canvas p-4 font-mono text-[13px] text-text-muted leading-relaxed">
              {activeStage.detail}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
