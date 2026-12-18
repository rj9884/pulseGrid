"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useEventStream } from "@/hooks/use-event-stream";
import { BrandMark } from "@/components/ui/brand-mark";

interface NavbarProps {
  transparentOnTop?: boolean;
}

export function Navbar({ transparentOnTop = false }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, logout } = useAuth();
  const { isConnected } = useEventStream();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    queryClient.clear();
    setMobileMenuOpen(false);
    router.push("/");
  };

  const navLinks = isAuthenticated
    ? [
        { href: "/", label: "Dashboard" },
        { href: "/incidents", label: "Incidents" },
        { href: "/alerts", label: "Alerts" },
        { href: "/status/global", label: "Status Page" },
      ]
    : [
        { href: "/", label: "Overview" },
        { href: "/status/global", label: "Status Page" },
      ];

  const isBorderlessTop = transparentOnTop && !scrolled && !mobileMenuOpen;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-[background-color,border-color,backdrop-filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
        isBorderlessTop
          ? "border-b border-transparent bg-transparent"
          : "border-b border-border-subtle bg-canvas/85 backdrop-blur-md"
      )}
    >
      <div className="container mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6 sm:gap-8 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <BrandMark className="h-7 w-7 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105" />
            <span className="font-bold text-[18px] text-text-primary tracking-[-0.025em]">
              PulseGrid
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-[14px] font-medium transition-[background-color,color] duration-150 whitespace-nowrap",
                    isActive
                      ? "bg-surface-card text-text-primary"
                      : "text-text-muted hover:text-text-primary hover:bg-surface-base"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isAuthenticated ? (
            <>
              <div
                className="hidden sm:flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-base px-3 py-1.5 text-[13px]"
                title={isConnected ? "SSE stream active" : "Connecting event stream"}
              >
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    isConnected ? "bg-brand-primary" : "bg-text-muted/50"
                  )}
                />
                <span className="text-text-secondary font-medium">
                  {isConnected ? "Stream connected" : "Connecting"}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-base px-3 py-1.5 text-[13px] font-medium text-text-muted hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 transition-[background-color,border-color,color] duration-150 cursor-pointer"
                title="Log out of session and return to home"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-[13px] sm:text-sm font-medium text-text-secondary hover:text-text-primary hover:bg-surface-card transition-[background-color,color] duration-150 whitespace-nowrap"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-brand-primary px-3.5 py-1.5 text-[13px] sm:text-sm font-semibold text-brand-ink hover:bg-brand-hover transition-colors duration-150 whitespace-nowrap"
              >
                Get Started
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center rounded-lg border border-border-subtle bg-surface-base p-2 text-text-secondary hover:text-text-primary cursor-pointer"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border-subtle bg-canvas/95 backdrop-blur-md px-4 py-3 space-y-1">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "block rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-surface-card text-text-primary"
                    : "text-text-muted hover:bg-surface-base hover:text-text-primary"
                )}
              >
                {link.label}
              </Link>
            );
          })}
          {isAuthenticated && (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
}
