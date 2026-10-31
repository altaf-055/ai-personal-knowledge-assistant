"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Check,
  ShieldCheck,
  KeyRound,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type AuthMode =
  | "signin"
  | "signup"
  | "forgot-password"
  | "reset-password"
  | "verify-email";

export interface AuthFormProps {
  initialMode?: AuthMode;
}

interface Notification {
  type: "error" | "success";
  message: string;
}

const passwordCriteria = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "1 uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "1 number", test: (p: string) => /\d/.test(p) },
  { label: "1 special character", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

function getStrengthLabel(count: number): string {
  if (count <= 1) return "Weak";
  if (count === 2) return "Fair";
  if (count === 3) return "Good";
  return "Strong";
}

function getStrengthColor(count: number): string {
  if (count <= 1) return "bg-red-500";
  if (count === 2) return "bg-amber-500";
  if (count === 3) return "bg-blue-500";
  return "bg-emerald-500";
}

function getStrengthTextColor(count: number): string {
  if (count <= 1) return "text-red-400";
  if (count === 2) return "text-amber-400";
  if (count === 3) return "text-blue-400";
  return "text-emerald-400";
}

export default function AuthForm({ initialMode = "signin" }: AuthFormProps = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Mode state - prioritize URL query param if valid, fallback to initialMode
  const [mode, setMode] = useState<AuthMode>(() => {
    const urlMode = searchParams.get("mode") as AuthMode | null;
    if (
      urlMode &&
      ["signin", "signup", "forgot-password", "reset-password", "verify-email"].includes(urlMode)
    ) {
      return urlMode;
    }
    return initialMode;
  });

  // Form Fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [rememberMe, setRememberMe] = useState(true);

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<Notification | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [resetComplete, setResetComplete] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const supabase = useMemo(() => createClient(), []);

  // Password criteria check
  const metCriteria = useMemo(
    () => passwordCriteria.filter((c) => c.test(password)),
    [password]
  );
  const metCount = metCriteria.length;

  // Sync mode and URL errors
  useEffect(() => {
    const urlMode = searchParams.get("mode") as AuthMode | null;
    if (
      urlMode &&
      ["signin", "signup", "forgot-password", "reset-password", "verify-email"].includes(urlMode)
    ) {
      setMode(urlMode);
    }

    const urlError = searchParams.get("error");
    if (urlError) {
      setNotification({
        type: "error",
        message: urlError.replace(/\+/g, " "),
      });
    }

    const paramEmail = searchParams.get("email");
    if (paramEmail) {
      setEmail(paramEmail);
    }
  }, [searchParams]);

  // Resend countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    setNotification(null);
    setShowPassword(false);
    setShowConfirmPassword(false);
    setResetSent(false);
    setResetComplete(false);
    if (newMode === "signin" || newMode === "signup") {
      setPassword("");
      setConfirmPassword("");
    }
    if (typeof window !== "undefined") {
      const targetPath =
        newMode === "signin"
          ? "/login"
          : newMode === "signup"
          ? "/signup"
          : newMode === "forgot-password"
          ? "/forgot-password"
          : newMode === "reset-password"
          ? "/reset-password"
          : "/auth/verify-email";
      window.history.pushState({}, "", targetPath);
    }
  };

  // 1. SIGN IN FLOW
  const handleSignIn = async () => {
    setLoading(true);
    setNotification(null);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        if (error.message.toLowerCase().includes("email not confirmed")) {
          switchMode("verify-email");
          setNotification({
            type: "error",
            message: "Please verify your email address to sign in.",
          });
          setLoading(false);
          return;
        }

        // Show exact required error message
        setNotification({
          type: "error",
          message: "Invalid email or password.",
        });
        setLoading(false);
        return;
      }

      if (data?.session) {
        // Successful login: allow access and navigate to dashboard
        window.location.href = "/dashboard";
        return;
      }
    } catch {
      setNotification({
        type: "error",
        message: "Invalid email or password.",
      });
    } finally {
      setLoading(false);
    }
  };

  // 2. SIGN UP FLOW
  const handleSignUp = async () => {
    if (password !== confirmPassword) {
      setNotification({
        type: "error",
        message: "Passwords do not match. Please re-enter.",
      });
      return;
    }

    if (password.length < 8) {
      setNotification({
        type: "error",
        message: "Password must be at least 8 characters long.",
      });
      return;
    }

    if (metCount < 2) {
      setNotification({
        type: "error",
        message: "Please choose a stronger password with at least 8 characters.",
      });
      return;
    }

    setLoading(true);
    setNotification(null);

    try {
      const callbackUrl = `${window.location.origin}/auth/callback?next=/dashboard`;

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
          emailRedirectTo: callbackUrl,
        },
      });

      if (error) {
        if (
          error.message.toLowerCase().includes("already registered") ||
          error.message.toLowerCase().includes("user already exists")
        ) {
          setNotification({
            type: "error",
            message: "An account with this email address already exists. Please sign in instead.",
          });
          setLoading(false);
          return;
        }
        setNotification({ type: "error", message: error.message });
        setLoading(false);
        return;
      }

      // Check if user already exists (Supabase returns empty identities array when email enumeration protection is on)
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setNotification({
          type: "error",
          message: "An account with this email address already exists. Please sign in instead.",
        });
        setLoading(false);
        return;
      }

      // If session exists immediately (e.g. auto-confirm enabled in Supabase)
      if (data?.session) {
        window.location.href = "/dashboard";
        return;
      }

      // Email confirmation required
      switchMode("verify-email");
      setNotification({
        type: "success",
        message: "Registration successful! A confirmation link has been sent to your email.",
      });
    } catch (err: unknown) {
      setNotification({
        type: "error",
        message: err instanceof Error ? err.message : "Registration failed. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  // 3. FORGOT PASSWORD FLOW
  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setNotification({
        type: "error",
        message: "Please enter your email address.",
      });
      return;
    }

    setLoading(true);
    setNotification(null);

    try {
      const resetRedirectUrl = `${window.location.origin}/auth/callback?next=/reset-password`;

      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: resetRedirectUrl,
      });

      if (error) {
        setNotification({ type: "error", message: error.message });
        setLoading(false);
        return;
      }

      setResetSent(true);
      setNotification({
        type: "success",
        message: "Password reset link sent to your email.",
      });
    } catch (err: unknown) {
      setNotification({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to send reset link.",
      });
    } finally {
      setLoading(false);
    }
  };

  // 4. RESET PASSWORD FLOW
  const handleResetPassword = async () => {
    if (password !== confirmPassword) {
      setNotification({
        type: "error",
        message: "Passwords do not match. Please re-enter.",
      });
      return;
    }

    if (password.length < 8) {
      setNotification({
        type: "error",
        message: "Password must be at least 8 characters long.",
      });
      return;
    }

    if (metCount < 2) {
      setNotification({
        type: "error",
        message: "Please choose a stronger password.",
      });
      return;
    }

    setLoading(true);
    setNotification(null);

    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setNotification({ type: "error", message: error.message });
        setLoading(false);
        return;
      }

      setResetComplete(true);
      setNotification({
        type: "success",
        message: "Your password has been successfully updated!",
      });
    } catch (err: unknown) {
      setNotification({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to update password.",
      });
    } finally {
      setLoading(false);
    }
  };

  // 5. RESEND VERIFICATION EMAIL
  const handleResendVerification = async () => {
    if (resendCooldown > 0 || !email.trim()) return;

    setLoading(true);
    setNotification(null);

    try {
      const callbackUrl = `${window.location.origin}/auth/callback?next=/dashboard`;

      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: callbackUrl },
      });

      if (error) {
        setNotification({ type: "error", message: error.message });
        setLoading(false);
        return;
      }

      setResendCooldown(60);
      setNotification({
        type: "success",
        message: "Verification email resent successfully. Please check your inbox.",
      });
    } catch (err: unknown) {
      setNotification({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to resend email.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    switch (mode) {
      case "signin":
        handleSignIn();
        break;
      case "signup":
        handleSignUp();
        break;
      case "forgot-password":
        handleForgotPassword();
        break;
      case "reset-password":
        handleResetPassword();
        break;
    }
  };

  return (
    <div className="w-full">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)]/95 p-6 sm:p-8 backdrop-blur-2xl shadow-elevated"
      >
        {/* Global Notifications (Error / Success) */}
        <AnimatePresence mode="wait">
          {notification && (
            <motion.div
              key="notification"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className={cn(
                "mb-6 flex items-start gap-3 rounded-xl p-3.5 text-xs leading-relaxed",
                notification.type === "error"
                  ? "border border-red-500/30 bg-red-500/10 text-red-400"
                  : "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
              )}
            >
              {notification.type === "error" ? (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
              )}
              <div className="flex-1 font-medium">{notification.message}</div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ══════════════════════════════════════════════════════════
            SCREEN 1: SIGN IN (EMAIL + PASSWORD)
           ══════════════════════════════════════════════════════════ */}
        {mode === "signin" && (
          <motion.div
            key="signin"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            {/* Header */}
            <div className="mb-6">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Sign In
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[var(--foreground-secondary)]">
                Enter your email address and password to access your knowledge base.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-[var(--foreground-secondary)]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode("forgot-password")}
                    className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-10 pr-10 py-2.5 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)] hover:text-white transition-colors"
                    title={showPassword ? "Hide Password" : "Show Password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--border)] bg-[var(--background-secondary)] text-blue-600 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-blue-600"
                  />
                  <span className="text-xs text-[var(--foreground-secondary)]">
                    Remember me on this device
                  </span>
                </label>
              </div>

              {/* Sign In Button */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-glow hover:shadow-glow-lg hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </form>

            {/* Footer switch to Sign Up */}
            <div className="mt-6 text-center text-xs text-[var(--foreground-muted)]">
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className="font-medium text-blue-400 hover:text-blue-300 transition-colors"
              >
                Sign Up
              </button>
            </div>
          </motion.div>
        )}

        {/* ══════════════════════════════════════════════════════════
            SCREEN 2: SIGN UP (NAME + EMAIL + PASSWORD + CONFIRM)
           ══════════════════════════════════════════════════════════ */}
        {mode === "signup" && (
          <motion.div
            key="signup"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            {/* Header */}
            <div className="mb-6">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Create Account
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[var(--foreground-secondary)]">
                Sign up with your email and password to start indexing documents.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Field 1: Full Name */}
              <div>
                <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]" />
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Field 2: Email Address */}
              <div>
                <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Field 3: Password */}
              <div>
                <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-10 pr-10 py-2.5 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)] hover:text-white transition-colors"
                    title={showPassword ? "Hide Password" : "Show Password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {/* Password Strength Indicator */}
                {password.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[var(--foreground-muted)]">Password Strength:</span>
                      <span className={cn("font-medium", getStrengthTextColor(metCount))}>
                        {getStrengthLabel(metCount)}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 h-1">
                      {[0, 1, 2, 3].map((step) => (
                        <div
                          key={step}
                          className={cn(
                            "h-full rounded-full transition-all duration-300",
                            step < metCount ? getStrengthColor(metCount) : "bg-[var(--border)]"
                          )}
                        />
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-1 pt-1 text-[10px] text-[var(--foreground-muted)]">
                      {passwordCriteria.map((c) => (
                        <span
                          key={c.label}
                          className={cn(c.test(password) && "text-emerald-400 font-medium")}
                        >
                          • {c.label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Field 4: Confirm Password */}
              <div>
                <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your password"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-10 pr-10 py-2.5 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)] hover:text-white transition-colors"
                    title={showConfirmPassword ? "Hide Password" : "Show Password"}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Terms and Privacy Notice */}
              <p className="text-[11px] text-[var(--foreground-muted)] leading-relaxed">
                By creating an account, you agree to our Terms of Service and Privacy Policy.
              </p>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-glow hover:shadow-glow-lg hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <span>Sign Up</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </form>

            {/* Footer switch to Sign In */}
            <div className="mt-6 text-center text-xs text-[var(--foreground-muted)]">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => switchMode("signin")}
                className="font-medium text-blue-400 hover:text-blue-300 transition-colors"
              >
                Sign In
              </button>
            </div>
          </motion.div>
        )}

        {/* ══════════════════════════════════════════════════════════
            SCREEN 3: FORGOT PASSWORD
           ══════════════════════════════════════════════════════════ */}
        {mode === "forgot-password" && (
          <motion.div
            key="forgot-password"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            {resetSent ? (
              <div className="text-center py-4 space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-glow">
                  <Mail className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Check your email</h2>
                  <p className="mt-1.5 text-xs text-[var(--foreground-secondary)] leading-relaxed">
                    We sent a password reset link to{" "}
                    <span className="font-semibold text-white">{email}</span>. Click the link to set a new password.
                  </p>
                </div>

                <div className="pt-2 space-y-2">
                  <button
                    type="button"
                    onClick={() => setResetSent(false)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-2.5 text-xs font-medium text-white hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    Didn&apos;t receive it? Try another email
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode("signin")}
                    className="w-full text-xs text-blue-400 hover:text-blue-300 transition-colors py-1"
                  >
                    Back to Sign In
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 mb-3">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Forgot Password
                  </h1>
                  <p className="mt-1 text-xs sm:text-sm text-[var(--foreground-secondary)]">
                    Enter your email address and we&apos;ll send you a link to reset your password.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1.5">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-glow hover:bg-blue-500 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Sending reset link...</span>
                      </>
                    ) : (
                      <span>Send Reset Link</span>
                    )}
                  </button>
                </form>

                <div className="mt-6 text-center text-xs text-[var(--foreground-muted)]">
                  Remember your password?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("signin")}
                    className="font-medium text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    Sign In
                  </button>
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* ══════════════════════════════════════════════════════════
            SCREEN 4: RESET PASSWORD
           ══════════════════════════════════════════════════════════ */}
        {mode === "reset-password" && (
          <motion.div
            key="reset-password"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            {resetComplete ? (
              <div className="text-center py-4 space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-glow">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Password Updated!</h2>
                  <p className="mt-1.5 text-xs text-[var(--foreground-secondary)] leading-relaxed">
                    Your password has been reset successfully. You can now sign in with your new password.
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => switchMode("signin")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-glow hover:bg-blue-500 transition-colors"
                  >
                    <span>Continue to Sign In</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 mb-3">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Reset Password
                  </h1>
                  <p className="mt-1 text-xs sm:text-sm text-[var(--foreground-secondary)]">
                    Please choose a new secure password for your account.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1.5">
                      New Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]" />
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter new password"
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-10 pr-10 py-2.5 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)] hover:text-white transition-colors"
                        title={showPassword ? "Hide Password" : "Show Password"}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    {/* Password Strength Meter */}
                    {password.length > 0 && (
                      <div className="mt-2 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[var(--foreground-muted)]">Password Strength:</span>
                          <span className={cn("font-medium", getStrengthTextColor(metCount))}>
                            {getStrengthLabel(metCount)}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5 h-1">
                          {[0, 1, 2, 3].map((step) => (
                            <div
                              key={step}
                              className={cn(
                                "h-full rounded-full transition-all duration-300",
                                step < metCount ? getStrengthColor(metCount) : "bg-[var(--border)]"
                              )}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1.5">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]" />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm new password"
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-10 pr-10 py-2.5 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)] hover:text-white transition-colors"
                        title={showConfirmPassword ? "Hide Password" : "Show Password"}
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-glow hover:bg-blue-500 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Updating password...</span>
                      </>
                    ) : (
                      <span>Reset Password</span>
                    )}
                  </button>
                </form>
              </>
            )}
          </motion.div>
        )}

        {/* ══════════════════════════════════════════════════════════
            SCREEN 5: VERIFY EMAIL
           ══════════════════════════════════════════════════════════ */}
        {mode === "verify-email" && (
          <motion.div
            key="verify-email"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
            className="text-center py-4 space-y-4"
          >
            <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-glow">
              <Mail className="h-8 w-8" />
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-[var(--surface)]">
                <Check className="h-2.5 w-2.5 text-white stroke-[3]" />
              </span>
            </div>

            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Verify your email
              </h1>
              <p className="mt-1.5 text-xs text-[var(--foreground-secondary)] leading-relaxed">
                We&apos;ve sent a verification link to{" "}
                <span className="font-semibold text-white">{email || "your email address"}</span>. Please check your inbox to confirm your account.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-xs text-[var(--foreground-muted)] leading-relaxed">
              Can&apos;t find it? Check your spam folder or click below to resend.
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resendCooldown > 0 || loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-glow hover:bg-blue-500 transition-all disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Resending...</span>
                  </>
                ) : resendCooldown > 0 ? (
                  <span>Resend available in {resendCooldown}s</span>
                ) : (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Resend Verification Email</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => switchMode("signin")}
                className="w-full text-xs text-[var(--foreground-muted)] hover:text-white transition-colors py-1 cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
