"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { RegisterSchema, type RegisterFormData } from "@/lib/schemas";
import { apiRequest, setAccessToken } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BrandMark } from "@/components/ui/brand-mark";
import { SignalCanvas } from "@/components/landing/signal-canvas";

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      email: "",
      password: "",
      role: "ADMIN",
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    setServerError(null);
    try {
      const res = await apiRequest<{ tokens: { access_token: string } }>("/auth/register", {
        method: "POST",
        body: JSON.stringify(data),
      });
      setAccessToken(res.tokens.access_token);
      router.push("/");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create account";
      setServerError(msg);
    }
  };

  return (
    <div className="relative min-h-screen bg-canvas text-text-secondary flex flex-col justify-between overflow-x-clip">
      <SignalCanvas />

      <header className="relative z-10 w-full border-b border-border-subtle/60 bg-canvas/70 backdrop-blur-md">
        <div className="container mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <BrandMark className="h-7 w-7 transition-transform duration-200 group-hover:scale-105" />
            <span className="font-bold text-[18px] text-text-primary tracking-[-0.025em]">
              PulseGrid
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/status/global"
              className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-text-muted hover:text-text-primary transition-colors"
            >
              Status Page
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-base px-3 py-1.5 text-[13px] font-medium text-text-secondary hover:border-border-hover hover:text-text-primary transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Overview</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border-default bg-surface-base/95 backdrop-blur-md p-6 sm:p-8 panel-sheen shadow-[0_32px_80px_-24px_rgba(0,0,0,0.9)] space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-[-0.03em] text-text-primary">
              Create your workspace
            </h1>
            <p className="text-[14px] text-text-muted">
              Deploy distributed HTTP monitoring with millisecond timing diagnostics.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {serverError && (
              <div className="rounded-lg bg-red-500/10 border border-red-500/35 p-3 text-[13px] text-red-400">
                {serverError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-text-secondary block">
                Email address
              </label>
              <Input
                type="email"
                placeholder="developer@pulsegrid.dev"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-[13px] text-red-400">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-text-secondary block">
                Password
              </label>
              <Input
                type="password"
                placeholder="At least 8 characters"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-[13px] text-red-400">{errors.password.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-text-secondary block">
                Initial role
              </label>
              <select
                {...register("role")}
                className="flex h-10 w-full rounded-lg border border-border-default bg-canvas px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:border-brand-primary"
              >
                <option value="ADMIN">Admin (Full Control)</option>
                <option value="VIEWER">Viewer (Read Only)</option>
              </select>
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Creating Account..." : "Create Account & Launch Console"}
            </Button>

            <div className="text-center text-[13px] text-text-muted pt-2">
              Already have an account?{" "}
              <Link href="/login" className="text-text-accent hover:underline font-medium">
                Sign In
              </Link>
            </div>
          </form>
        </div>
      </main>

      <footer className="relative z-10 w-full border-t border-border-subtle/60 py-5 text-center text-[13px] text-text-muted">
        PulseGrid Distributed Telemetry
      </footer>
    </div>
  );
}
