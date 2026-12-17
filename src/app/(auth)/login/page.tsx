"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import {
  BookOpen,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Zap,
  Send,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

function LoginForm() {
  const {
    user,
    loading: authLoading,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    sendPasswordReset,
  } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState<"signin" | "signup">(
    searchParams.get("tab") === "signup" ? "signup" : "signin"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      if (!user.emailVerified && user.providerData.some((p) => p.providerId === "password")) {
        router.replace("/verify-email");
      } else {
        router.replace("/dashboard");
      }
    }
  }, [user, authLoading, router]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please enter both email and password");
      return;
    }
    setIsSubmitting(true);
    try {
      await signInWithEmail(email, password);
      toast.success("Welcome back to your ledger");
    } catch (err: any) {
      console.error(err);
      let msg = "Failed to sign in. Please check your credentials.";
      if (
        err.code === "auth/invalid-credential" ||
        err.code === "auth/user-not-found" ||
        err.code === "auth/wrong-password"
      ) {
        msg = "Invalid email or password. Please try again.";
      }
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please enter email and password");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }
    setIsSubmitting(true);
    try {
      await signUpWithEmail(email, password, displayName);
      toast.success("Account created! Please verify your email.");
      router.replace("/verify-email");
    } catch (err: any) {
      console.error(err);
      let msg = "Failed to create account.";
      if (err.code === "auth/email-already-in-use") {
        msg = "An account with this email already exists. Please sign in instead.";
      }
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
      toast.success("Signed in with Google");
      router.replace("/dashboard");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Google sign-in failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      toast.error("Please enter your registered email address");
      return;
    }
    setIsSendingReset(true);
    try {
      await sendPasswordReset(resetEmail.trim());
      setResetSent(true);
      toast.success("Password reset instructions dispatched.");
    } catch {
      setResetSent(true);
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex bg-transparent text-foreground selection:bg-accent/20">
      {/* LEFT PANEL: Editorial Ledger Preview */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between border-r border-border bg-surface-subtle/55 p-10 xl:p-14 relative overflow-hidden">
        <div className="relative space-y-4">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <BookOpen className="h-4 w-4" strokeWidth={2} />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-display text-xl font-medium tracking-tight text-foreground">
                FinChat
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-foreground-muted px-1.5 py-0.5 border border-border rounded-md bg-surface">
                Finance
              </span>
            </div>
          </Link>

          <h2 className="font-display text-3xl xl:text-4xl font-medium tracking-tight text-foreground leading-[1.15] pt-4">
            Track spending &amp; split bills, <br />
            <span className="text-accent italic">just by chatting.</span>
          </h2>
          <p className="text-sm text-foreground-muted max-w-md leading-relaxed">
            Record expenses, share trip costs with friends, and check your balance in plain everyday language.
          </p>
        </div>

        {/* Simulated Folio Card */}
        <div className="relative my-8 rounded-2xl border border-border bg-surface card-shadow p-5 space-y-4 max-w-lg border-l-4 border-l-accent">
          <div className="flex items-center justify-between border-b border-border pb-2.5 text-[10px] font-mono text-foreground-muted uppercase tracking-wider">
            <span>LIVE EXAMPLE</span>
            <span className="text-positive font-semibold flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-positive" />
              AUTO-SAVED
            </span>
          </div>

          <div className="flex items-start gap-2.5">
            <div className="h-6 w-6 rounded-md bg-primary text-primary-foreground flex items-center justify-center text-[10px] font-mono font-bold shrink-0">
              YOU
            </div>
            <div className="rounded-xl bg-surface-subtle border border-border px-3 py-2 text-xs text-foreground">
              &ldquo;Spent ₹1,800 on team dinner, Sam owes ₹600, Priya owes ₹600&rdquo;
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-accent font-semibold">
              <Sparkles className="h-3 w-3" />
              <span>Parsed &amp; Posted (3 Entries)</span>
            </div>

            <div className="divide-y divide-border rounded-xl border border-border bg-background/70 text-xs font-mono">
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-foreground">Food &amp; Dining (Your Share)</span>
                <span className="font-semibold text-negative">−₹600.00</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-foreground">Sam · Debt Tab</span>
                <span className="font-semibold text-positive">+₹600.00</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-foreground">Priya · Debt Tab</span>
                <span className="font-semibold text-positive">+₹600.00</span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-2.5 text-[11px] font-mono text-foreground-muted">
              <span>Running Ledger Total</span>
              <span className="font-bold text-foreground">₹42,500.00</span>
            </div>
          </div>
        </div>

        <div className="relative grid grid-cols-3 gap-3 border-t border-border pt-5 text-[11px] font-mono text-foreground-muted">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-positive shrink-0" />
            <span>AES-256 BYOK</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Send className="h-3.5 w-3.5 text-info shrink-0" />
            <span>Telegram Sync</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-accent shrink-0" />
            <span>Offline PWA</span>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Auth Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-8 lg:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center lg:text-left space-y-2">
            <Link href="/" className="inline-flex items-center gap-2 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                <BookOpen className="h-4 w-4" />
              </div>
              <span className="font-display text-xl font-medium tracking-tight text-foreground">
                FinChat
              </span>
            </Link>

            <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
              {activeTab === "signin" ? "Welcome back" : "Create your account"}
            </h1>
            <p className="text-xs text-foreground-muted">
              {activeTab === "signin"
                ? "Sign in to view your transactions and insights."
                : "Get started with FinChat in seconds."}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-7 card-shadow">
            {/* Segmented Tab Switcher */}
            <div className="grid grid-cols-2 rounded-xl border border-border bg-surface-subtle p-1 mb-6">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("signin");
                  setForgotPasswordOpen(false);
                }}
                className={`h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "signin" && !forgotPasswordOpen
                    ? "bg-surface text-foreground shadow-xs"
                    : "text-foreground-muted hover:text-foreground"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("signup");
                  setForgotPasswordOpen(false);
                }}
                className={`h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "signup" && !forgotPasswordOpen
                    ? "bg-surface text-foreground shadow-xs"
                    : "text-foreground-muted hover:text-foreground"
                }`}
              >
                Create Account
              </button>
            </div>

            {forgotPasswordOpen ? (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="font-semibold text-sm text-foreground">
                    Reset Your Password
                  </h3>
                  <p className="text-xs text-foreground-muted">
                    Enter your email to receive password reset instructions.
                  </p>
                </div>

                {resetSent ? (
                  <div className="rounded-xl border border-border bg-surface-subtle p-4 space-y-3 text-center">
                    <CheckCircle2 className="h-6 w-6 text-positive mx-auto" />
                    <p className="text-xs text-foreground">
                      If an account exists for <strong>{resetEmail}</strong>, a password reset link has been sent.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotPasswordOpen(false);
                        setResetSent(false);
                        setResetEmail("");
                      }}
                      className="text-xs font-mono text-accent hover:underline cursor-pointer"
                    >
                      Return to Sign In
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleForgotPassword} className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="reset-email" className="text-[11px] font-mono uppercase text-foreground-muted">
                        Registered Email
                      </label>
                      <input
                        id="reset-email"
                        type="email"
                        required
                        placeholder="you@example.com"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-sm text-foreground focus:border-border-strong focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setForgotPasswordOpen(false)}
                        className="px-3.5 h-10 text-xs font-medium text-foreground-muted hover:text-foreground cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSendingReset}
                        className="px-4 h-10 rounded-xl bg-primary hover:bg-primary/90 text-xs font-semibold text-primary-foreground transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                      >
                        {isSendingReset && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>Send Reset Link</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmitting}
                  className="w-full h-11 flex items-center justify-center gap-2.5 rounded-xl border border-border bg-surface-subtle/50 hover:bg-surface-subtle px-4 text-xs font-semibold text-foreground transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      fill="#EA4335"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <div className="relative flex items-center justify-center">
                  <div className="w-full border-t border-border" />
                  <span className="absolute bg-surface px-2.5 text-[10px] font-mono uppercase text-foreground-muted">
                    or with email
                  </span>
                </div>

                <form
                  onSubmit={activeTab === "signin" ? handleSignIn : handleSignUp}
                  className="space-y-4"
                >
                  {activeTab === "signup" && (
                    <div className="space-y-1.5">
                      <label htmlFor="auth-name" className="text-[11px] font-mono uppercase text-foreground-muted">
                        Full Name
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        placeholder="Alex Morgan"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-sm text-foreground focus:border-border-strong focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="auth-email" className="text-[11px] font-mono uppercase text-foreground-muted">
                      Email Address
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="alex@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-sm text-foreground focus:border-border-strong focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="auth-password" className="text-[11px] font-mono uppercase text-foreground-muted">
                        Password
                      </label>
                      {activeTab === "signin" && (
                        <button
                          type="button"
                          onClick={() => {
                            setForgotPasswordOpen(true);
                            setResetEmail(email);
                          }}
                          className="text-[11px] font-mono text-accent hover:underline cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete={activeTab === "signin" ? "current-password" : "new-password"}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 pr-11 text-sm text-foreground focus:border-border-strong focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-lg text-foreground-muted hover:text-foreground cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-11 flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary/90 text-xs font-semibold text-primary-foreground transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                    <span>
                      {activeTab === "signin" ? "Sign In to Ledger" : "Create Ledger Account"}
                    </span>
                  </button>
                </form>
              </div>
            )}
          </div>

          <p className="text-center text-[11px] text-foreground-muted">
            By continuing, you agree to FinChat&apos;s privacy-first accounting terms.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="flex items-center gap-2 text-xs font-mono text-foreground-muted">
            <Loader2 className="h-4 w-4 animate-spin text-accent" />
            <span>Loading sign-in...</span>
          </div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
