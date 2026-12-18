"use client";

import * as React from "react";
import { CheckCircle2, AlertTriangle, AlertCircle, Clock, X, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CheckResultSummary } from "@/lib/schemas";

interface UptimeBarProps {
  checks?: CheckResultSummary[];
  uptime?: number | null;
  totalChecks?: number;
  barCount?: number;
  className?: string;
  showLabels?: boolean;
}

interface BarSlot {
  index: number;
  status: "empty" | "up" | "down" | "degraded";
  label: string;
  check?: CheckResultSummary;
}

function getStatusText(code?: number | null, isUp?: boolean): string {
  if (!code) return isUp ? "HTTP 200 OK" : "Unreachable";
  const texts: Record<number, string> = {
    200: "HTTP 200 OK",
    201: "HTTP 201 Created",
    204: "HTTP 204 No Content",
    301: "HTTP 301 Moved Permanently",
    302: "HTTP 302 Found",
    304: "HTTP 304 Not Modified",
    400: "HTTP 400 Bad Request",
    401: "HTTP 401 Unauthorized",
    403: "HTTP 403 Forbidden",
    404: "HTTP 404 Not Found",
    408: "HTTP 408 Request Timeout",
    429: "HTTP 429 Too Many Requests",
    500: "HTTP 500 Internal Server Error",
    502: "HTTP 502 Bad Gateway",
    503: "HTTP 503 Service Unavailable",
    504: "HTTP 504 Gateway Timeout",
  };
  return texts[code] || `HTTP ${code}`;
}

function formatRelativeTime(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  if (diffMs < 0 || isNaN(diffMs)) return "just now";
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  return `${days}d ago`;
}

export function UptimeBar({
  checks = [],
  uptime,
  totalChecks,
  barCount = 40,
  className,
  showLabels = true,
}: UptimeBarProps) {
  const [selectedSlotIndex, setSelectedSlotIndex] = React.useState<number | null>(null);

  const bars: BarSlot[] = React.useMemo(() => {
    if (checks && checks.length > 0) {
      const recent = checks.slice(-barCount);
      const emptyCount = Math.max(0, barCount - recent.length);
      const slots: BarSlot[] = [];

      for (let i = 0; i < emptyCount; i++) {
        slots.push({
          index: i,
          status: "empty",
          label: "No check recorded in this window",
        });
      }

      for (let i = 0; i < recent.length; i++) {
        const check = recent[i];
        let status: "up" | "down" | "degraded" = "up";
        if (!check.is_up) {
          status = "down";
        } else if (check.latency_ms >= 1000) {
          status = "degraded";
        }

        const formattedTime = new Date(check.checked_at).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });

        const label = check.is_up
          ? `HTTP ${check.status_code ?? 200} | ${check.latency_ms}ms | ${formattedTime} (Click to inspect)`
          : `${check.error_message || "Probe failed"} (HTTP ${check.status_code ?? "N/A"}) | ${check.latency_ms}ms | ${formattedTime} (Click to inspect)`;

        slots.push({
          index: emptyCount + i,
          status,
          label,
          check,
        });
      }

      return slots;
    }

    return Array.from({ length: barCount }, (_, i) => ({
      index: i,
      status: "empty" as const,
      label: "Awaiting initial probe",
    }));
  }, [checks, barCount]);

  const hasChecks = (totalChecks ?? checks.length) > 0;
  const displayUptime = uptime !== null && uptime !== undefined ? `${uptime.toFixed(2)}%` : "--";
  const selectedSlot = selectedSlotIndex !== null ? bars[selectedSlotIndex] : null;

  return (
    <div className={cn("space-y-2.5", className)}>
      <div
        role="group"
        aria-label="Uptime check history"
        className="flex items-center gap-[3px] h-7 w-full py-0.5"
      >
        {bars.map((bar, idx) => {
          const isSelected = selectedSlotIndex === idx;
          return (
            <button
              key={idx}
              type="button"
              role="button"
              tabIndex={0}
              title={bar.label}
              aria-label={bar.label}
              aria-pressed={isSelected}
              onClick={() => setSelectedSlotIndex(isSelected ? null : idx)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedSlotIndex(isSelected ? null : idx);
                }
              }}
              className={cn(
                "h-full flex-1 rounded-[2px] transition-[background-color,transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-text-primary",
                bar.status === "up" && "bg-emerald-500/85 hover:bg-brand-primary hover:scale-y-115",
                bar.status === "degraded" && "bg-amber-500/90 hover:bg-amber-400 hover:scale-y-115",
                bar.status === "down" && "bg-red-500/90 hover:bg-red-400 hover:scale-y-115",
                bar.status === "empty" && "bg-surface-elevated/65 hover:bg-surface-elevated",
                isSelected && "ring-2 ring-text-primary scale-y-125 z-10 brightness-125"
              )}
            />
          );
        })}
      </div>

      {showLabels && (
        <div className="flex flex-wrap items-center justify-between gap-y-1.5 text-[13px] text-text-muted">
          <div className="flex items-center gap-2">
            <span>{hasChecks ? "Recent checks" : "Awaiting initial probe"}</span>
            <span className="text-text-muted/40 hidden sm:inline">/</span>
            <span className="text-text-muted/75 hidden sm:inline">
              click any bar to inspect
            </span>
          </div>

          <span
            className={cn(
              "font-mono text-[13px] font-medium tabular-nums",
              hasChecks && (uptime ?? 0) >= 99 && "text-emerald-400",
              hasChecks && (uptime ?? 0) < 99 && (uptime ?? 0) > 0 && "text-amber-400",
              hasChecks && (uptime ?? 0) === 0 && "text-red-400",
              !hasChecks && "text-text-muted font-normal"
            )}
          >
            {hasChecks ? `${displayUptime} uptime (${totalChecks ?? checks.length} checks)` : "No check data"}
          </span>
        </div>
      )}

      {selectedSlot && (
        <div className="relative mt-2 p-4 rounded-xl border border-border-default bg-surface-card panel-sheen text-[13px]">
          <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-border-subtle">
            <div className="flex items-center gap-2.5 flex-wrap">
              {selectedSlot.status === "up" && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Operational (&lt;1s)
                </span>
              )}
              {selectedSlot.status === "degraded" && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-400">
                  <AlertTriangle className="h-4 w-4" />
                  Degraded Latency (≥1s)
                </span>
              )}
              {selectedSlot.status === "down" && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-red-400">
                  <AlertCircle className="h-4 w-4" />
                  Probe Failed / Outage
                </span>
              )}
              {selectedSlot.status === "empty" && (
                <span className="inline-flex items-center gap-1.5 font-medium text-text-muted">
                  <Info className="h-4 w-4" />
                  No Check Recorded
                </span>
              )}
              <span className="text-text-muted font-mono text-xs tabular-nums">
                Slot #{selectedSlot.index + 1} of {barCount}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {selectedSlot.check && (
                <span className="text-xs text-text-muted font-mono flex items-center gap-1.5 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-text-muted/75" />
                  {formatRelativeTime(selectedSlot.check.checked_at)}
                </span>
              )}
              <button
                type="button"
                onClick={() => setSelectedSlotIndex(null)}
                aria-label="Close probe details"
                className="text-text-muted hover:text-text-primary p-1 rounded-md hover:bg-surface-hover transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {selectedSlot.check ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-2.5 rounded-lg bg-surface-base border border-border-subtle">
                  <span className="text-xs text-text-muted block">Response</span>
                  <span
                    className={cn(
                      "font-mono font-semibold text-sm mt-0.5 block truncate tabular-nums",
                      selectedSlot.check.is_up ? "text-emerald-400" : "text-red-400"
                    )}
                  >
                    {getStatusText(selectedSlot.check.status_code, selectedSlot.check.is_up)}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-surface-base border border-border-subtle">
                  <span className="text-xs text-text-muted block">Total Latency</span>
                  <span
                    className={cn(
                      "font-mono font-semibold text-sm mt-0.5 block tabular-nums",
                      !selectedSlot.check.is_up
                        ? "text-red-400"
                        : selectedSlot.check.latency_ms < 1000
                        ? "text-emerald-400"
                        : "text-amber-400"
                    )}
                  >
                    {selectedSlot.check.latency_ms} ms
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-surface-base border border-border-subtle">
                  <span className="text-xs text-text-muted block">DNS / TLS Handshake</span>
                  <span className="font-mono font-semibold text-sm text-text-primary mt-0.5 block tabular-nums">
                    {selectedSlot.check.dns_ms !== undefined && selectedSlot.check.dns_ms !== null
                      ? `${selectedSlot.check.dns_ms === 0 ? "<1" : selectedSlot.check.dns_ms}ms`
                      : "--"}
                    {" / "}
                    {selectedSlot.check.tls_ms !== undefined && selectedSlot.check.tls_ms !== null
                      ? `${selectedSlot.check.tls_ms === 0 ? "<1" : selectedSlot.check.tls_ms}ms`
                      : "--"}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-surface-base border border-border-subtle">
                  <span className="text-xs text-text-muted block">TTFB (First Byte)</span>
                  <span className="font-mono font-semibold text-sm text-text-primary mt-0.5 block tabular-nums">
                    {selectedSlot.check.ttfb_ms !== undefined && selectedSlot.check.ttfb_ms !== null
                      ? `${selectedSlot.check.ttfb_ms === 0 ? "<1" : selectedSlot.check.ttfb_ms} ms`
                      : "--"}
                  </span>
                </div>
              </div>

              {selectedSlot.check.error_message && (
                <div className="p-3 rounded-lg bg-red-950/40 border border-red-900/50 text-red-300 text-xs font-mono flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block text-red-200">Probe Failure Diagnostic:</span>
                    <span>{selectedSlot.check.error_message}</span>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted pt-2 border-t border-border-subtle/70 font-mono">
                <span>Timestamp: {new Date(selectedSlot.check.checked_at).toISOString()}</span>
                <span>Click another bar or close</span>
              </div>
            </div>
          ) : (
            <div className="py-2 text-center text-text-muted text-[13px]">
              <p>No probe execution was recorded in this slot window.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
