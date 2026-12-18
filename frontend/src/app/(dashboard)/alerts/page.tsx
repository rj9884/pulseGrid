"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Bell, CheckCircle2, ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest } from "@/lib/api";
import { AlertChannel, AlertChannelFormData, AlertChannelSchema } from "@/lib/schemas";
import { Navbar } from "@/components/ui/navbar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";

export default function AlertsPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const { data: channels = [], isLoading } = useQuery<AlertChannel[]>({
    queryKey: ["alerts"],
    queryFn: () => apiRequest<AlertChannel[]>("/alerts"),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AlertChannelFormData>({
    resolver: zodResolver(AlertChannelSchema),
  });

  const createMutation = useMutation({
    mutationFn: (data: AlertChannelFormData) =>
      apiRequest<AlertChannel>("/alerts", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      setModalError(null);
      setIsModalOpen(false);
      reset();
    },
    onError: (err: Error) => {
      setModalError(err.message || "Failed to add alert channel");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/alerts/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
    },
  });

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
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-text-primary">
                Alert Routing &amp; Integrations
              </h1>
              <p className="text-[15px] text-text-muted">
                Configure webhook endpoints for automated incident dispatch to Slack, Discord, and paging tools.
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
              <span>Add Webhook</span>
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Configured notification destinations</CardTitle>
            <CardDescription>
              Webhooks are fired immediately upon incident open and recovery transitions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="py-12 text-center text-sm text-text-muted">
                Loading configured alert channels...
              </div>
            ) : channels.length === 0 ? (
              <div className="rounded-xl border border-border-subtle bg-canvas/50 p-12 text-center space-y-3">
                <Bell className="mx-auto h-8 w-8 text-text-muted" />
                <div className="space-y-1">
                  <p className="text-[15px] font-semibold text-text-primary">
                    No notification destinations configured
                  </p>
                  <p className="text-sm text-text-muted">
                    Connect a webhook endpoint to receive real-time incident notifications.
                  </p>
                </div>
                <Button onClick={() => setIsModalOpen(true)} variant="outline" className="mt-2">
                  Add Slack or Discord Webhook
                </Button>
              </div>
            ) : (
              <div className="rounded-xl border border-border-subtle divide-y divide-border-subtle overflow-hidden">
                {channels.map((ch) => (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between p-4 sm:p-5 bg-surface-card/40 hover:bg-surface-card/75 transition-colors gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-semibold text-text-primary text-base">
                          {ch.name}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Active</span>
                        </span>
                      </div>
                      <p className="text-[13px] text-text-muted font-mono truncate max-w-xs sm:max-w-lg">
                        {ch.webhook_url}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(ch.id)}
                      className="p-2 rounded-lg hover:bg-red-500/10 text-text-muted hover:text-red-400 transition-colors cursor-pointer shrink-0"
                      title="Remove channel"
                      aria-label="Remove channel"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Notification Webhook"
      >
        <form onSubmit={handleSubmit((data) => createMutation.mutate(data))} className="space-y-4">
          {modalError && (
            <div className="rounded-lg bg-red-500/10 border border-red-500/35 p-3 text-[13px] text-red-400">
              {modalError}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-text-secondary block">
              Channel name
            </label>
            <Input placeholder="e.g. #ops-incidents" {...register("name")} />
            {errors.name && <p className="text-[13px] text-red-400">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-text-secondary block">
              Webhook destination URL
            </label>
            <Input placeholder="https://hooks.slack.com/services/..." {...register("webhook_url")} />
            {errors.webhook_url && (
              <p className="text-[13px] text-red-400">{errors.webhook_url.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border-subtle">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Connecting..." : "Save Webhook"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
