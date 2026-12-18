import Link from "next/link";
import { CheckCircle2, AlertTriangle, AlertCircle, ArrowLeft } from "lucide-react";
import { Monitor } from "@/lib/schemas";
import { UptimeBar } from "@/components/ui/uptime-bar";
import { BrandMark } from "@/components/ui/brand-mark";

async function getStatusSummary(): Promise<{
  system_status: string;
  total_monitors: number;
  monitors_up: number;
  monitors_down: number;
  monitors: Monitor[];
}> {
  const apiBase = process.env.BACKEND_URL
    ? `${process.env.BACKEND_URL.replace(/\/$/, "")}/api/v1`
    : process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";
  try {
    const res = await fetch(`${apiBase}/public/status`, {
      cache: "no-store",
    });
    if (!res.ok) {
      return {
        system_status: "OPERATIONAL",
        total_monitors: 0,
        monitors_up: 0,
        monitors_down: 0,
        monitors: [],
      };
    }
    return res.json();
  } catch {
    return {
      system_status: "OPERATIONAL",
      total_monitors: 0,
      monitors_up: 0,
      monitors_down: 0,
      monitors: [],
    };
  }
}

export default async function PublicStatusPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getStatusSummary();

  const isAllOperational = data.system_status === "OPERATIONAL" && data.monitors_down === 0;

  return (
    <div className="min-h-screen bg-canvas text-text-secondary flex flex-col">
      <header className="sticky top-0 z-40 w-full border-b border-border-subtle bg-canvas/85 backdrop-blur-md">
        <div className="container mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <BrandMark className="h-7 w-7 transition-transform duration-200 group-hover:scale-105" />
            <span className="font-bold text-[18px] text-text-primary tracking-[-0.025em]">
              PulseGrid
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-base px-3 py-1.5 text-[13px] font-medium text-text-secondary hover:border-border-hover hover:text-text-primary transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Dashboard</span>
            </Link>
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center rounded-lg px-3 py-1.5 text-[13px] font-medium text-text-muted hover:text-text-primary transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 border-b border-border-subtle">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-text-primary capitalize tracking-[-0.03em]">
              {slug} Status
            </h1>
            <p className="text-[15px] text-text-muted">
              Real-time infrastructure health and endpoint availability.
            </p>
          </div>
          <span className="text-[13px] font-mono text-text-muted tabular-nums">
            {data.monitors_up} / {data.total_monitors} operational
          </span>
        </div>

        <div
          className={`rounded-xl border p-6 flex items-center gap-4 panel-sheen ${
            isAllOperational
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : data.monitors_down > 0 && data.monitors_up > 0
              ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
              : "border-red-500/30 bg-red-500/10 text-red-300"
          }`}
        >
          {isAllOperational ? (
            <CheckCircle2 className="h-8 w-8 text-emerald-400 shrink-0" />
          ) : data.monitors_down > 0 && data.monitors_up > 0 ? (
            <AlertTriangle className="h-8 w-8 text-amber-400 shrink-0" />
          ) : (
            <AlertCircle className="h-8 w-8 text-red-400 shrink-0" />
          )}
          <div>
            <h2 className="text-lg sm:text-xl font-bold tracking-[-0.02em] text-text-primary">
              {isAllOperational
                ? "All Systems Operational"
                : data.monitors_down > 0 && data.monitors_up > 0
                ? "Partial System Degradation"
                : "Active Major Outage"}
            </h2>
            <p className="text-sm opacity-90 mt-0.5">
              {data.monitors_up} of {data.total_monitors} monitored endpoints reporting nominal response latencies.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-text-primary">
              System components &amp; availability
            </h3>
            <span className="text-[13px] text-text-muted">Live probe telemetry</span>
          </div>

          <div className="rounded-xl border border-border-default bg-surface-base divide-y divide-border-subtle panel-sheen">
            {data.monitors.length === 0 ? (
              <div className="p-10 text-center text-sm text-text-muted">
                No public monitors configured for this status page.
              </div>
            ) : (
              data.monitors.map((mon) => (
                <div key={mon.id} className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-0.5 min-w-0">
                      <span className="font-semibold text-text-primary text-base block">
                        {mon.name}
                      </span>
                      <span className="text-[13px] text-text-muted block font-mono truncate">
                        {mon.url}
                      </span>
                    </div>

                    <div className="shrink-0">
                      {mon.status === "UP" ? (
                        <span className="inline-flex items-center gap-1.5 text-[13px] text-emerald-400 font-semibold">
                          <span className="h-2 w-2 rounded-full bg-emerald-400" />
                          <span>Operational</span>
                        </span>
                      ) : mon.status === "DOWN" ? (
                        <span className="inline-flex items-center gap-1.5 text-[13px] text-red-400 font-semibold">
                          <span className="h-2 w-2 rounded-full bg-red-400" />
                          <span>Outage</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[13px] text-text-muted font-medium">
                          <span>{mon.status}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <UptimeBar
                    checks={mon.recent_checks}
                    uptime={mon.uptime_24h}
                    totalChecks={mon.total_checks}
                    barCount={36}
                  />
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      <footer className="w-full border-t border-border-subtle py-6 text-center text-[13px] text-text-muted">
        Powered by PulseGrid Distributed Telemetry
      </footer>
    </div>
  );
}
