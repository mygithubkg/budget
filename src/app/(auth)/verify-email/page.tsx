"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Mail, CheckCircle2, RefreshCw, LogOut, Loader2, BookOpen } from "lucide-react";
import { toast } from "sonner";

export default function VerifyEmailPage() {
  const { user, loading, checkEmailVerified, sendVerificationEmail, logout } = useAuth();
  const router = useRouter();

  const [resendCooldown, setResendCooldown] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace("/login");
        return;
      }
      if (user.emailVerified) {
        router.replace("/dashboard");
        return;
      }
    }

    const interval = setInterval(async () => {
      if (user && !user.emailVerified) {
        const verified = await checkEmailVerified();
        if (verified) {
          toast.success("Email verified successfully! Welcome to FinChat.");
          router.replace("/dashboard");
        }
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [user, loading, router, checkEmailVerified]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleManualCheck = async () => {
    setIsChecking(true);
    try {
      const verified = await checkEmailVerified();
      if (verified) {
        toast.success("Email verified! Opening your dashboard...");
        router.replace("/dashboard");
      } else {
        toast.info("Verification pending. Please check your inbox and spam folder.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to check verification status");
    } finally {
      setIsChecking(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setIsResending(true);
    try {
      await sendVerificationEmail();
      toast.success("A new verification link has been sent to your email.");
      setResendCooldown(60);
    } catch (err: any) {
      toast.error(err.message || "Failed to resend verification email");
    } finally {
      setIsResending(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex items-center gap-2 text-xs font-mono text-foreground-muted">
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
          <span>Loading account...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-transparent px-4 py-12 text-foreground">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <BookOpen className="h-5 w-5" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
            Verify Your Email
          </h1>
          <p className="text-[11px] font-mono text-foreground-muted uppercase tracking-wider">
            Confirm your email to activate your account
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 card-shadow space-y-5">
          <div className="flex items-center justify-center">
            <div className="h-14 w-14 rounded-2xl bg-accent-soft border border-accent/25 flex items-center justify-center text-accent">
              <Mail className="h-7 w-7" />
            </div>
          </div>

          <div className="text-center space-y-2">
            <p className="text-sm text-foreground">
              We have dispatched a verification link to:
            </p>
            <p className="text-xs font-mono font-semibold text-foreground px-3 py-1.5 bg-surface-subtle rounded-lg border border-border inline-block break-all">
              {user?.email}
            </p>
            <p className="text-xs text-foreground-muted pt-1 leading-relaxed">
              Click the link in your email to activate your account. This page advances automatically once verified.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleManualCheck}
              disabled={isChecking}
              className="w-full h-11 flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary/90 text-xs font-semibold text-primary-foreground transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isChecking ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>I Have Verified My Email</span>
            </button>

            <button
              type="button"
              onClick={handleResend}
              disabled={resendCooldown > 0 || isResending}
              className="w-full h-11 flex items-center justify-center gap-2 rounded-xl border border-border bg-surface-subtle hover:bg-surface-hover text-xs font-medium text-foreground transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isResending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>
                {resendCooldown > 0
                  ? `Resend available in ${resendCooldown}s`
                  : "Resend Verification Email"}
              </span>
            </button>
          </div>

          <div className="border-t border-border pt-4 flex items-center justify-between text-xs font-mono text-foreground-muted">
            <span>Wrong email?</span>
            <button
              type="button"
              onClick={handleLogout}
              className="text-negative hover:underline flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
