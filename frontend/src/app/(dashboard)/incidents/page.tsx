"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle, Clock, ArrowLeft } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Incident } from "@/lib/schemas";
import { Navbar } from "@/components/ui/navbar";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { formatDuration } from "@/lib/utils";

export default function IncidentsPage() {
  const { data: incidents = [], isLoading } = useQuery<Incident[]>({
    queryKey: ["incidents"],
    queryFn: () => apiRequest<Incident[]>("/incidents"),
  });

  const openIncidents = incidents.filter((i) => i.status === "OPEN");

  return (
    <div className="min-h-screen bg-canvas text-text-secondary flex flex-col">
      <Navbar />

      <main className="container mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10 flex-1 space-y-8">
        <div className="space-y-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-text-muted hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </Link>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-text-primary">
              Incidents &amp; Outages
            </h1>
            <p className="text-[15px] text-text-muted">
              Chronological record of detected service disruptions and automated recovery timelines.
            </p>
          </div>
        </div>

        {openIncidents.length > 0 && (
          <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-5 text-red-200 space-y-1.5">
            <div className="flex items-center gap-2.5 font-semibold text-base">
              <AlertTriangle className="h-5 w-5 text-red-400" />
              <span>{openIncidents.length} active incident(s) in progress</span>
            </div>
            <p className="text-[14px] text-red-200/85 pl-7">
              Automated webhook notifications have been dispatched to your configured channels.
            </p>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Incident audit trail</CardTitle>
            <CardDescription>
              Every state transition recorded once consecutive failure thresholds are crossed
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="py-12 text-center text-sm text-text-muted">
                Loading incident history stream...
              </div>
            ) : incidents.length === 0 ? (
              <div className="py-14 text-center text-sm text-text-muted flex flex-col items-center gap-2.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
                  <CheckCircle className="h-5 w-5" />
                </div>
                <span className="font-semibold text-text-primary text-base">
                  All systems operational
                </span>
                <span className="text-[14px] text-text-muted">
                  Zero incidents recorded across all monitored endpoints.
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                {incidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 sm:p-5 rounded-xl border border-border-default bg-surface-card/50 hover:border-border-hover transition-colors gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-text-primary text-base">
                          {inc.monitor_name || "Endpoint Monitor"}
                        </span>
                        <Badge variant={inc.status === "OPEN" ? "destructive" : "success"}>
                          {inc.status}
                        </Badge>
                      </div>
                      <p className="text-[13px] text-text-muted font-mono">
                        {inc.cause}
                      </p>
                    </div>

                    <div className="flex items-center gap-6 text-[13px] text-text-muted">
                      <div>
                        <span className="text-text-muted block">Started</span>
                        <span className="font-mono text-text-secondary tabular-nums">
                          {new Date(inc.started_at).toLocaleString()}
                        </span>
                      </div>
                      {inc.resolved_at && (
                        <div>
                          <span className="text-text-muted block">Downtime</span>
                          <span className="font-semibold text-text-primary inline-flex items-center gap-1 font-mono tabular-nums">
                            <Clock className="h-3.5 w-3.5 text-text-accent" />
                            <span>{formatDuration(inc.duration_seconds ?? 0)}</span>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
