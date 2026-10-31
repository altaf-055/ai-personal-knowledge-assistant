"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Search,
  Shield,
  Zap,
  Check,
  Quote,
  Sparkles,
  Lock,
  Database,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";

const features = [
  { icon: Shield, label: "Secure Document Storage" },
  { icon: Search, label: "AI-Powered Search" },
  { icon: FileText, label: "Source-Based Answers" },
  { icon: Zap, label: "Fast Knowledge Retrieval" },
];

const quotes = [
  "Knowledge is power, but organized knowledge is transformational.",
  "An investment in knowledge pays the best interest.",
  "Your documents contain answers. Let AI help you discover them.",
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % quotes.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative flex min-h-screen w-full overflow-hidden bg-[var(--background)]">
      {/* ───────────────── LEFT SIDE — Product Showcase ───────────────── */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden border-r border-[var(--border)] lg:flex">
        {/* Ambient glow gradients */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-blue-600/20 blur-[120px]" />
          <div className="absolute bottom-0 right-0 h-[340px] w-[340px] rounded-full bg-indigo-600/15 blur-[100px]" />
          <div className="absolute left-1/2 top-1/2 h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-600/10 blur-[90px]" />
        </div>

        {/* Background grid pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(var(--foreground-muted) 1px, transparent 1px), linear-gradient(90deg, var(--foreground-muted) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Glassmorphism card wrapper */}
        <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14">
          {/* Logo */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Link href="/" className="group inline-flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-2xl shadow-glow ring-1 ring-blue-500/30 transition-transform group-hover:scale-105">
                🧠
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-bold tracking-tight text-white group-hover:text-blue-300 transition-colors">
                  AI Personal Knowledge Assistant
                </span>
                <span className="text-[11px] font-medium text-blue-400">
                  Private AI • Semantic Vector Knowledge Base
                </span>
              </div>
            </Link>
          </motion.div>

          {/* Main content */}
          <div className="flex flex-col gap-9 max-w-xl">
            {/* Headline & description */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="space-y-4"
            >
              <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white xl:text-5xl">
                Turn Documents Into{" "}
                <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-400 bg-clip-text text-transparent">
                  Intelligence
                </span>
              </h1>

              <p className="text-sm sm:text-base leading-relaxed text-[var(--foreground-secondary)]">
                Upload PDF, DOCX, TXT, MD, CSV, JSON, and code files. Build a
                searchable personal knowledge base and get AI-powered answers
                backed by your documents.
              </p>
            </motion.div>

            {/* Feature checklist */}
            <motion.ul
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.35 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {features.map((feature, i) => (
                <motion.li
                  key={feature.label}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.4 + i * 0.1 }}
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)]/60 px-3.5 py-2.5 backdrop-blur-sm"
                >
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-blue-400">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </div>
                  <span className="text-xs font-semibold text-white">
                    {feature.label}
                  </span>
                </motion.li>
              ))}
            </motion.ul>

            {/* Inspirational Quotes Section */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.7 }}
              className="relative overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-950/20 via-[var(--surface)]/80 to-[var(--surface)]/90 p-6 backdrop-blur-xl shadow-glow"
            >
              <Quote className="absolute right-5 top-4 h-9 w-9 text-blue-500/15" />

              <div className="relative min-h-[58px] flex items-center">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={quoteIndex}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.45 }}
                    className="text-sm italic leading-relaxed text-[var(--foreground)] font-serif"
                  >
                    &ldquo;{quotes[quoteIndex]}&rdquo;
                  </motion.p>
                </AnimatePresence>
              </div>

              {/* Dots indicator */}
              <div className="mt-4 flex gap-1.5 items-center">
                {quotes.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setQuoteIndex(i)}
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                      i === quoteIndex
                        ? "w-6 bg-blue-400"
                        : "w-1.5 bg-white/20 hover:bg-white/40"
                    )}
                    aria-label={`Go to quote ${i + 1}`}
                  />
                ))}
              </div>
            </motion.div>
          </div>

          {/* Bottom security assurance */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.9 }}
            className="flex items-center gap-3 pt-6 border-t border-[var(--border)] text-xs text-[var(--foreground-muted)]"
          >
            <div className="flex items-center gap-1.5 text-blue-400">
              <Lock className="h-3.5 w-3.5" />
              <Database className="h-3.5 w-3.5" />
              <Shield className="h-3.5 w-3.5" />
            </div>
            <span>
              Enterprise-grade encryption with Supabase Row-Level Security
            </span>
          </motion.div>
        </div>
      </div>

      {/* ───────────────── RIGHT SIDE — Auth Form Container ───────────────── */}
      <div className="relative flex w-full flex-col items-center justify-center px-4 py-8 sm:px-8 lg:w-1/2">
        {/* Subtle ambient glow on right side */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-24 top-1/3 h-[320px] w-[320px] rounded-full bg-blue-600/[0.08] blur-[100px]" />
          <div className="absolute -left-20 bottom-1/4 h-[280px] w-[280px] rounded-full bg-indigo-600/[0.06] blur-[90px]" />
        </div>

        {/* Mobile-only logo */}
        <div className="mb-6 flex w-full max-w-md justify-center lg:hidden">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-2xl shadow-glow ring-1 ring-blue-500/30">
              🧠
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold text-white">
                AI Personal Knowledge Assistant
              </span>
              <span className="text-[10px] text-blue-400">
                Turn Documents Into Intelligence
              </span>
            </div>
          </Link>
        </div>

        {/* Centered form card container */}
        <div className="relative z-10 w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
