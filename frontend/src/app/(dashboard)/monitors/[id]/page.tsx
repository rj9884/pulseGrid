"use client";

import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, XCircle, Zap } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Monitor, LatencyBucket } from "@/lib/schemas";
import { Navbar } from "@/components/ui/navbar";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { LatencyChart } from "@/components/charts/latency-chart";
import { UptimeBar } from "@/components/ui/uptime-bar";
import { cn } from "@/lib/utils";

interface CheckItem {
  id: number;
  status_code: number | null;
  latency_ms: number;
  dns_ms: number;
  connect_ms: number;
  tls_ms: number;
  ttfb_ms: number;
  is_up: boolean;
  error_message?: string | null;
  checked_at: string;
}

export default function MonitorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const { data, isLoading } = useQuery<{ monitor: Monitor; metrics: LatencyBucket[] }>({
    queryKey: ["monitor-detail", id],
    queryFn: () => apiRequest(`/monitors/${id}`),
  });

  const { data: checks = [] } = useQuery<CheckItem[]>({
    queryKey: ["monitor-checks", id],
    queryFn: () => apiRequest(`/monitors/${id}/checks?limit=30`),
  });

  if (isLoading || !data) {
    return (
      <div className="min-h-screen bg-canvas text-text-secondary flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-sm text-text-muted">
          Loading monitor telemetry stream...
        </div>
      </div>
    );
  }

  const { monitor, metrics } = data;

  return (
    <div className="min-h-screen bg-canvas text-text-secondary flex flex-col">
      <Navbar />

      <main className="container mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10 flex-1 space-y-8">
        <div className="space-y-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-text-muted hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-text-primary">
                  {monitor.name}
                </h1>
                <Badge
                  variant={
                    monitor.status === "UP"
                      ? "success"
                      : monitor.status === "DOWN"
                      ? "destructive"
                      : "secondary"
                  }
                >
                  {monitor.status}
                </Badge>
              </div>
              <p className="text-[13px] sm:text-sm text-text-muted font-mono flex items-center gap-2 flex-wrap">
                <span className="text-text-primary font-semibold">{monitor.method}</span>
                <span className="text-text-secondary break-all">{monitor.url}</span>
              </p>
            </div>

            <div
              className={cn(
                "text-sm font-mono font-semibold tabular-nums",
                (monitor.total_checks ?? 0) === 0 && "text-text-muted",
                (monitor.total_checks ?? 0) > 0 && monitor.status === "UP" && "text-emerald-400",
                (monitor.total_checks ?? 0) > 0 && monitor.status === "DOWN" && "text-red-400"
              )}
            >
              {(monitor.total_checks ?? 0) > 0 &&
              monitor.uptime_24h !== null &&
              monitor.uptime_24h !== undefined
                ? `${monitor.uptime_24h}% Operational`
                : "Awaiting initial probe"}
            </div>
          </div>
        </div>

        <Card className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-text-primary">
              Recent availability &amp; execution history
            </h2>
          </div>
          <UptimeBar
            checks={monitor.recent_checks}
            uptime={monitor.uptime_24h}
            totalChecks={monitor.total_checks}
            barCount={48}
          />
        </Card>

        <div className="rounded-xl border border-border-default bg-surface-base panel-sheen grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border-subtle">
          <div className="p-5 space-y-1">
            <p className="text-[13px] text-text-muted">Check interval</p>
            <p className="text-xl font-bold text-text-primary font-mono tabular-nums">
              {monitor.interval_seconds}s
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-[13px] text-text-muted">Timeout deadline</p>
            <p className="text-xl font-bold text-text-primary font-mono tabular-nums">
              {monitor.timeout_ms}ms
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-[13px] text-text-muted">Expected HTTP code</p>
            <p className="text-xl font-bold text-text-primary font-mono tabular-nums">
              {monitor.expected_status}
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-[13px] text-text-muted">Consecutive failures</p>
            <p
              className={cn(
                "text-xl font-bold font-mono tabular-nums",
                monitor.consecutive_failures > 0 ? "text-amber-400" : "text-text-primary"
              )}
            >
              {monitor.consecutive_failures}
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>24-hour latency profile (p50 / p95 / p99)</CardTitle>
            <CardDescription>
              Percentile distribution aggregated over hourly buckets
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LatencyChart data={metrics} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent prober executions</CardTitle>
            <CardDescription>
              Network phase waterfall breakdown across DNS, TCP connect, TLS handshake, and TTFB
            </CardDescription>
          </CardHeader>
          <CardContent>
            {checks.length === 0 ? (
              <div className="text-center py-10 text-sm text-text-muted">
                <Zap className="mx-auto h-6 w-6 text-text-muted/60 mb-2" />
                No prober checks recorded yet. Next cycle scheduled shortly.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-border-subtle">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-border-subtle bg-surface-card text-text-muted font-medium">
                    <tr>
                      <th className="py-3 px-3.5">Status</th>
                      <th className="py-3 px-3.5">HTTP code</th>
                      <th className="py-3 px-3.5">Total</th>
                      <th className="py-3 px-3.5">Phase waterfall</th>
                      <th className="py-3 px-3.5">DNS</th>
                      <th className="py-3 px-3.5">Connect</th>
                      <th className="py-3 px-3.5">TLS</th>
                      <th className="py-3 px-3.5">TTFB</th>
                      <th className="py-3 px-3.5">Checked at</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle font-mono tabular-nums">
                    {checks.map((c) => {
                      const total = Math.max(1, c.latency_ms);
                      const dnsW = (c.dns_ms / total) * 100;
                      const connW = ((c.connect_ms ?? 0) / total) * 100;
                      const tlsW = (c.tls_ms / total) * 100;
                      const ttfbW = (c.ttfb_ms / total) * 100;
                      return (
                        <tr key={c.id} className="hover:bg-surface-card/60 transition-colors">
                          <td className="py-2.5 px-3.5 font-sans">
                            {c.is_up ? (
                              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>UP</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-red-400 font-semibold">
                                <XCircle className="h-3.5 w-3.5" />
                                <span>FAIL</span>
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3.5 text-text-primary">
                            {c.status_code ?? "--"}
                          </td>
                          <td className="py-2.5 px-3.5 font-semibold text-text-primary">
                            {c.latency_ms}ms
                          </td>
                          <td className="py-2.5 px-3.5 min-w-[120px]">
                            <div className="flex h-2 w-28 overflow-hidden rounded-full bg-canvas border border-border-subtle">
                              <span style={{ width: `${dnsW}%` }} className="bg-sky-400" />
                              <span style={{ width: `${connW}%` }} className="bg-indigo-400" />
                              <span style={{ width: `${tlsW}%` }} className="bg-teal-300" />
                              <span style={{ width: `${ttfbW}%` }} className="bg-brand-primary" />
                            </div>
                          </td>
                          <td className="py-2.5 px-3.5 text-text-muted">{c.dns_ms}ms</td>
                          <td className="py-2.5 px-3.5 text-text-muted">{c.connect_ms ?? 0}ms</td>
                          <td className="py-2.5 px-3.5 text-text-muted">{c.tls_ms}ms</td>
                          <td className="py-2.5 px-3.5 text-text-muted">{c.ttfb_ms}ms</td>
                          <td className="py-2.5 px-3.5 text-text-muted font-sans">
                            {new Date(c.checked_at).toLocaleTimeString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
