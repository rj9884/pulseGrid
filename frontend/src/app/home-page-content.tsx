"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pause,
  Play,
  Trash2,
  ArrowUpRight,
  Activity,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Search,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Monitor, MonitorFormData, MonitorSchema } from "@/lib/schemas";
import { useAuth } from "@/hooks/use-auth";
import { Navbar } from "@/components/ui/navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { UptimeBar } from "@/components/ui/uptime-bar";
import { SignalCanvas } from "@/components/landing/signal-canvas";
import { ProbeWorkbench } from "@/components/landing/probe-workbench";
import { ArchitectureAnatomy } from "@/components/landing/architecture-anatomy";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

interface PublicStatusData {
  system_status: string;
  total_monitors: number;
  monitors_up: number;
  monitors_down: number;
  monitors: Monitor[];
}

interface HomePageContentProps {
  initialPublicStatus: PublicStatusData;
}

export function HomePageContent({ initialPublicStatus }: HomePageContentProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { isAuthenticated, token } = useAuth();

  if (!mounted) {
    return (
      <div className="min-h-screen bg-canvas text-text-secondary flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-sm text-text-muted">
          Loading telemetry workspace...
        </div>
      </div>
    );
  }

  return isAuthenticated ? (
    <AuthenticatedDashboard token={token} />
  ) : (
    <PublicHomeOverview initialData={initialPublicStatus} />
  );
}

// ==========================================
// 1. Authenticated Telemetry & Uptime Monitor
// ==========================================
type StatusFilter = "ALL" | "UP" | "DOWN" | "PAUSED";

function AuthenticatedDashboard({ token }: { token: string | null }) {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const { data: monitors = [], isLoading } = useQuery<Monitor[]>({
    queryKey: ["monitors"],
    queryFn: () => apiRequest<Monitor[]>("/monitors"),
    enabled: typeof window !== "undefined" && !!token,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MonitorFormData>({
    resolver: zodResolver(MonitorSchema),
    defaultValues: {
      name: "",
      url: "",
      method: "GET",
      expected_status: 200,
      interval_seconds: 60,
      timeout_ms: 5000,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: MonitorFormData) =>
      apiRequest<Monitor>("/monitors", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["monitors"] });
      setModalError(null);
      setIsModalOpen(false);
      reset();
    },
    onError: (err: Error) => {
      setModalError(err.message || "Failed to create monitor");
    },
  });

  const togglePauseMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiRequest(`/monitors/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !isActive }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["monitors"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/monitors/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["monitors"] });
    },
  });

  const totalMonitors = monitors.length;
  const upMonitors = monitors.filter((m) => m.status === "UP").length;
  const downMonitors = monitors.filter((m) => m.status === "DOWN").length;
  const monitorsWithData = monitors.filter(
    (m) => (m.total_checks ?? 0) > 0 && m.uptime_24h !== null && m.uptime_24h !== undefined
  );
  const avgUptime =
    monitorsWithData.length > 0
      ? (
          monitorsWithData.reduce((acc, m) => acc + (m.uptime_24h ?? 0), 0) /
          monitorsWithData.length
        ).toFixed(2)
      : null;

  const filteredMonitors = monitors.filter((mon) => {
    const matchesSearch =
      searchQuery.trim() === "" ||
      mon.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      mon.url.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (statusFilter === "ALL") return true;
    if (statusFilter === "PAUSED") return !mon.is_active || mon.status === "PAUSED";
    return mon.status === statusFilter;
  });

  return (
    <div className="min-h-screen bg-canvas text-text-secondary flex flex-col">
      <Navbar />

      <main className="container mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10 flex-1 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-text-primary">
              Telemetry &amp; Uptime Monitor
            </h1>
            <p className="text-[15px] text-text-muted">
              Real-time endpoint checks, phase latencies, and automated incident detection.
            </p>
          </div>
          <Button
            onClick={() => {
              setModalError(null);
              setIsModalOpen(true);
            }}
            className="self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Create Monitor</span>
          </Button>
        </div>

        <div className="rounded-xl border border-border-default bg-surface-base panel-sheen grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border-subtle">
          <div className="p-5 space-y-1.5">
            <span className="text-[13px] font-medium text-text-muted block">Total monitors</span>
            <span className="text-2xl sm:text-3xl font-bold text-text-primary tracking-[-0.03em] tabular-nums block">
              {isLoading ? "--" : totalMonitors}
            </span>
          </div>

          <div className="p-5 space-y-1.5">
            <span className="text-[13px] font-medium text-text-muted block">Operational</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-emerald-400 tracking-[-0.03em] tabular-nums">
                {isLoading ? "--" : upMonitors}
              </span>
              {!isLoading && (
                <span className="text-[13px] text-text-muted tabular-nums">
                  of {totalMonitors}
                </span>
              )}
            </div>
          </div>

          <div className="p-5 space-y-1.5">
            <span className="text-[13px] font-medium text-text-muted block">Active outages</span>
            <span
              className={cn(
                "text-2xl sm:text-3xl font-bold tracking-[-0.03em] tabular-nums block",
                !isLoading && downMonitors > 0 ? "text-red-400" : "text-text-primary"
              )}
            >
              {isLoading ? "--" : downMonitors}
            </span>
          </div>

          <div className="p-5 space-y-1.5">
            <span className="text-[13px] font-medium text-text-muted block">24h availability</span>
            <div className="flex items-center gap-2.5">
              <span className="text-2xl sm:text-3xl font-bold text-text-primary tracking-[-0.03em] tabular-nums">
                {isLoading ? "--" : avgUptime === null ? "100.00%" : `${avgUptime}%`}
              </span>
              {!isLoading && (
                <span
                  className={cn(
                    "text-[13px] font-medium",
                    downMonitors > 0 ? "text-red-400" : "text-brand-primary"
                  )}
                >
                  {downMonitors > 0 ? "Degraded" : "Healthy"}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-base font-semibold text-text-primary">
                Registered endpoints {isLoading ? "" : `(${monitors.length})`}
              </h2>
              <div
                role="tablist"
                aria-label="Filter monitors by status"
                className="inline-flex rounded-lg border border-border-subtle bg-surface-base p-0.5 gap-0.5"
              >
                {(
                  [
                    { key: "ALL", label: "All" },
                    { key: "UP", label: "Up" },
                    { key: "DOWN", label: "Down" },
                    { key: "PAUSED", label: "Paused" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={statusFilter === tab.key}
                    onClick={() => setStatusFilter(tab.key)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-[13px] font-medium transition-colors cursor-pointer",
                      statusFilter === tab.key
                        ? "bg-surface-elevated text-text-primary"
                        : "text-text-muted hover:text-text-primary"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by name or URL"
                className="pl-9 h-9"
                aria-label="Filter monitors"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="rounded-xl border border-border-subtle bg-surface-base p-12 text-center text-sm text-text-muted">
              Loading monitor telemetry stream...
            </div>
          ) : monitors.length === 0 ? (
            <div className="rounded-xl border border-border-default bg-surface-base p-12 text-center space-y-3 panel-sheen">
              <Activity className="mx-auto h-8 w-8 text-text-muted" />
              <div className="space-y-1">
                <p className="text-[15px] font-semibold text-text-primary">
                  No endpoints configured yet
                </p>
                <p className="text-sm text-text-muted">
                  Register your first HTTP endpoint to begin continuous probing and latency tracking.
                </p>
              </div>
              <Button onClick={() => setIsModalOpen(true)} variant="outline" className="mt-2">
                Register first endpoint
              </Button>
            </div>
          ) : filteredMonitors.length === 0 ? (
            <div className="rounded-xl border border-border-subtle bg-surface-base p-10 text-center text-sm text-text-muted">
              No monitors match your current filter.
            </div>
          ) : (
            <div className="rounded-xl border border-border-default bg-surface-base divide-y divide-border-subtle panel-sheen overflow-hidden">
              {filteredMonitors.map((mon) => (
                <div
                  key={mon.id}
                  className="p-5 sm:p-6 hover:bg-surface-card/60 transition-colors duration-150 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <Link
                          href={`/monitors/${mon.id}`}
                          className="font-semibold text-text-primary hover:text-text-accent transition-colors inline-flex items-center gap-1.5 text-base"
                        >
                          <span>{mon.name}</span>
                          <ArrowUpRight className="h-4 w-4 text-text-muted" />
                        </Link>
                        <Badge
                          variant={
                            mon.status === "UP"
                              ? "success"
                              : mon.status === "DOWN"
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {mon.status}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[13px] text-text-muted font-mono">
                        <span className="text-text-secondary font-semibold">{mon.method}</span>
                        <span className="truncate max-w-xs sm:max-w-lg">{mon.url}</span>
                        <span>every {mon.interval_seconds}s</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-5 sm:gap-7 self-start md:self-auto">
                      <div className="text-left md:text-right">
                        <div className="text-[13px] text-text-muted">24h uptime</div>
                        <div className="text-base font-bold text-text-primary font-mono tabular-nums">
                          {mon.uptime_24h !== null && mon.uptime_24h !== undefined
                            ? `${mon.uptime_24h.toFixed(2)}%`
                            : "100.00%"}
                        </div>
                      </div>

                      <div className="text-left md:text-right">
                        <div className="text-[13px] text-text-muted">Avg latency</div>
                        <div className="text-base font-bold text-text-primary font-mono tabular-nums">
                          {mon.avg_latency_24h ? `${mon.avg_latency_24h}ms` : "--"}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 border-l border-border-subtle pl-4">
                        <button
                          type="button"
                          onClick={() =>
                            togglePauseMutation.mutate({ id: mon.id, isActive: mon.is_active })
                          }
                          className="p-2 text-text-muted hover:text-text-primary rounded-lg hover:bg-surface-elevated transition-colors cursor-pointer"
                          title={mon.is_active ? "Pause Prober" : "Resume Prober"}
                          aria-label={mon.is_active ? "Pause Prober" : "Resume Prober"}
                        >
                          {mon.is_active ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              confirm(`Are you sure you want to delete monitor "${mon.name}"?`)
                            ) {
                              deleteMutation.mutate(mon.id);
                            }
                          }}
                          className="p-2 text-text-muted hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors cursor-pointer"
                          title="Delete Monitor"
                          aria-label="Delete Monitor"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <UptimeBar
                    checks={mon.recent_checks}
                    uptime={mon.uptime_24h}
                    totalChecks={mon.total_checks}
                    barCount={36}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Register New Endpoint"
      >
        <form onSubmit={handleSubmit((data) => createMutation.mutate(data))} className="space-y-4">
          {modalError && (
            <div className="rounded-lg bg-red-500/10 border border-red-500/35 p-3 text-[13px] text-red-400">
              {modalError}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-text-secondary block">
              Monitor name
            </label>
            <Input placeholder="Core API Gateway" {...register("name")} />
            {errors.name && <p className="text-[13px] text-red-400">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-text-secondary block">
              Target endpoint URL
            </label>
            <Input placeholder="https://api.yourdomain.com/health" {...register("url")} />
            {errors.url && <p className="text-[13px] text-red-400">{errors.url.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-text-secondary block">
                HTTP method
              </label>
              <select
                {...register("method")}
                className="flex h-10 w-full rounded-lg border border-border-default bg-canvas px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:border-brand-primary"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="HEAD">HEAD</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-text-secondary block">
                Expected status
              </label>
              <Input type="number" {...register("expected_status", { valueAsNumber: true })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-text-secondary block">
                Interval (seconds)
              </label>
              <Input type="number" {...register("interval_seconds", { valueAsNumber: true })} />
              {errors.interval_seconds && (
                <p className="text-[13px] text-red-400">{errors.interval_seconds.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-text-secondary block">
                Timeout (ms)
              </label>
              <Input type="number" {...register("timeout_ms", { valueAsNumber: true })} />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border-subtle">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || createMutation.isPending}>
              {createMutation.isPending ? "Configuring..." : "Deploy Monitor"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ==========================================
// 2. Public Landing & Telemetry Stage
// ==========================================
function PublicHomeOverview({ initialData }: { initialData: PublicStatusData }) {
  const { data: publicStatus, isLoading, isError } = useQuery<PublicStatusData>({
    queryKey: ["public-status"],
    queryFn: () => apiRequest<PublicStatusData>("/public/status"),
    initialData,
  });

  const isAllOperational =
    publicStatus?.system_status === "OPERATIONAL" && (publicStatus?.monitors_down ?? 0) === 0;

  return (
    <div className="min-h-screen bg-canvas text-text-secondary flex flex-col">
      <div className="relative overflow-x-clip">
        <SignalCanvas />
        <Navbar transparentOnTop />

        <section className="relative z-10 container mx-auto max-w-7xl px-4 sm:px-6 pt-12 sm:pt-20 pb-16 sm:pb-24 space-y-12 sm:space-y-14">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <h1 className="text-[clamp(2.75rem,6.8vw,5.5rem)] font-bold tracking-[-0.04em] leading-[0.95] text-display-ink">
              Watch every endpoint in real time.
            </h1>

            <p className="text-[16px] sm:text-[18px] text-text-secondary leading-relaxed max-w-2xl mx-auto">
              Distributed HTTP probing with phase-level DNS, TLS, and TTFB timing over an instant event stream.
            </p>

            <div className="pt-1 flex justify-center">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-brand-primary px-6 py-3 text-[15px] font-semibold text-brand-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] hover:bg-brand-hover transition-colors duration-150"
              >
                <span>Start monitoring free</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="max-w-6xl mx-auto">
            <ProbeWorkbench />
          </div>
        </section>
      </div>

      <main className="container mx-auto max-w-7xl px-4 sm:px-6 pb-20 flex-1 space-y-24">
        <section className="pt-12 border-t border-border-subtle space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-text-primary">
                Live infrastructure telemetry
              </h2>
              <p className="text-[15px] text-text-muted">
                Real-time probe results streamed from active public endpoints.
              </p>
            </div>
            <Link
              href="/status/global"
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-text-accent hover:underline self-start sm:self-auto"
            >
              <span>Open public status page</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div
            className={cn(
              "rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
              isAllOperational
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : (publicStatus?.monitors_down ?? 0) > 0 && (publicStatus?.monitors_up ?? 0) > 0
                ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                : "border-red-500/30 bg-red-500/10 text-red-300"
            )}
          >
            <div className="flex items-center gap-3.5">
              {isAllOperational ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle
                  className={cn(
                    "h-6 w-6 shrink-0",
                    (publicStatus?.monitors_down ?? 0) > 0 && (publicStatus?.monitors_up ?? 0) > 0
                      ? "text-amber-400"
                      : "text-red-400"
                  )}
                />
              )}
              <div>
                <div className="text-base font-semibold text-text-primary">
                  {isAllOperational
                    ? "All systems operational"
                    : (publicStatus?.monitors_down ?? 0) > 0 && (publicStatus?.monitors_up ?? 0) > 0
                    ? "Partial infrastructure degradation"
                    : "Active incident detected"}
                </div>
                <p className="text-[14px] opacity-90">
                  {publicStatus?.monitors_up ?? 0} of {publicStatus?.total_monitors ?? 0} public services responding within SLA.
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right text-[13px] font-mono text-text-secondary tabular-nums">
              {publicStatus?.monitors?.length ?? 0} active feeds
            </div>
          </div>

          {isLoading && !isError ? (
            <div className="rounded-xl border border-border-subtle bg-surface-base p-10 text-center text-sm text-text-muted">
              Loading public prober telemetry...
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-8 text-center text-sm text-red-300">
              Unable to reach telemetry feed right now.{" "}
              <Link href="/status/global" className="underline ml-1">
                Check status board
              </Link>
            </div>
          ) : !publicStatus?.monitors || publicStatus.monitors.length === 0 ? (
            <div className="rounded-xl border border-border-default bg-surface-base p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 panel-sheen">
              <div className="space-y-1">
                <p className="text-[15px] font-semibold text-text-primary">
                  No public monitors published yet
                </p>
                <p className="text-[14px] text-text-muted">
                  Register an account and deploy your first HTTP monitor to stream live checks here.
                </p>
              </div>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-text-accent hover:underline shrink-0"
              >
                <span>Register endpoint</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="rounded-xl border border-border-default bg-surface-base divide-y divide-border-subtle panel-sheen">
              {publicStatus.monitors.map((mon) => (
                <div key={mon.id} className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-semibold text-text-primary text-base">
                          {mon.name}
                        </span>
                        <Badge variant={mon.status === "UP" ? "success" : "destructive"}>
                          {mon.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-[13px] text-text-muted font-mono">
                        <span className="text-text-secondary font-semibold">{mon.method}</span>
                        <span className="truncate max-w-xs sm:max-w-lg">{mon.url}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 self-start sm:self-auto">
                      <div className="text-left sm:text-right">
                        <div className="text-[13px] text-text-muted">24h uptime</div>
                        <div className="text-base font-bold text-text-primary font-mono tabular-nums">
                          {mon.uptime_24h !== null && mon.uptime_24h !== undefined
                            ? `${mon.uptime_24h.toFixed(2)}%`
                            : "100.00%"}
                        </div>
                      </div>
                      <div className="text-left sm:text-right">
                        <div className="text-[13px] text-text-muted">Avg latency</div>
                        <div className="text-base font-bold text-text-primary font-mono tabular-nums">
                          {mon.avg_latency_24h ? `${mon.avg_latency_24h}ms` : "--"}
                        </div>
                      </div>
                    </div>
                  </div>

                  <UptimeBar
                    checks={mon.recent_checks}
                    uptime={mon.uptime_24h}
                    totalChecks={mon.total_checks}
                    barCount={36}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        <ArchitectureAnatomy />

        <section className="pt-16 border-t border-border-subtle">
          <div className="rounded-2xl border border-border-default bg-surface-base p-8 sm:p-12 panel-sheen flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-text-primary">
                Ready to watch your endpoints?
              </h2>
              <p className="text-[15px] text-text-muted leading-relaxed">
                Configure HTTP probes, inspect millisecond roundtrip waterfalls, and route real-time incident webhooks in under a minute.
              </p>
            </div>
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-primary px-6 py-3 text-[15px] font-semibold text-brand-ink hover:bg-brand-hover transition-colors duration-150 self-start lg:self-auto shrink-0"
            >
              <span>Create free workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="w-full border-t border-border-subtle py-8">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-text-muted">
          <span>PulseGrid Distributed Telemetry</span>
          <div className="flex items-center gap-6">
            <Link href="/status/global" className="hover:text-text-primary transition-colors">
              Status Page
            </Link>
            <Link href="/login" className="hover:text-text-primary transition-colors">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-text-primary transition-colors">
              Get Started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
