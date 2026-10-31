"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  TrendingUp,
  Zap,
  Clock,
  Sparkles,
  Search,
  FileText,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Layers,
  Cpu,
} from "lucide-react";
import { cn } from "@/lib/utils";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 },
};

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState<"7d" | "30d" | "90d">("30d");

  const queryVolumeData = [
    { day: "Mon", queries: 142, tokens: "420k" },
    { day: "Tue", queries: 215, tokens: "680k" },
    { day: "Wed", queries: 289, tokens: "890k" },
    { day: "Thu", queries: 340, tokens: "1.1M" },
    { day: "Fri", queries: 310, tokens: "940k" },
    { day: "Sat", queries: 112, tokens: "310k" },
    { day: "Sun", queries: 85, tokens: "220k" },
  ];

  const maxQueries = Math.max(...queryVolumeData.map((d) => d.queries));

  const topTopics = [
    { topic: "Supabase pgvector indexing & cosine similarity", count: 324, confidence: "99.1%" },
    { topic: "Next.js 15 Server Actions & streaming SSR", count: 286, confidence: "98.4%" },
    { topic: "Document chunking strategies & overlap windows", count: 219, confidence: "97.8%" },
    { topic: "OpenAI vs Gemini text-embedding-3 benchmarks", count: 184, confidence: "96.5%" },
    { topic: "JWT session lifecycle in Next.js middleware", count: 142, confidence: "99.4%" },
  ];

  const latencyBreakdown = [
    { metric: "P50 (Median)", time: "185 ms", status: "Optimal" },
    { metric: "P90", time: "380 ms", status: "Fast" },
    { metric: "P99", time: "740 ms", status: "Acceptable" },
    { metric: "Vector Index Scan", time: "28 ms", status: "Sub-millisecond" },
  ];

  return (
    <div className="min-h-full p-6 lg:p-8 space-y-6">
      {/* ─── Header ─── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <BarChart3 className="h-6 w-6 text-blue-400" />
            Analytics & Insights
          </h1>
          <p className="mt-1 text-sm text-[var(--foreground-secondary)]">
            Monitor query volume, vector retrieval latencies, and AI knowledge coverage.
          </p>
        </div>

        {/* Time range selector */}
        <div className="flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
          {(["7d", "30d", "90d"] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                timeRange === range
                  ? "bg-blue-600 text-white shadow-glow"
                  : "text-[var(--foreground-muted)] hover:text-white"
              )}
            >
              {range === "7d" ? "Last 7 days" : range === "30d" ? "Last 30 days" : "Last 90 days"}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Stat Cards ─── */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <motion.div variants={item} className="stat-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--foreground-muted)] uppercase tracking-wider">
              Total AI Queries
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
              <Search className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-white">1,492</p>
          <div className="mt-1 flex items-center gap-1 text-xs text-emerald-400">
            <TrendingUp className="h-3 w-3" />
            <span>+18.4%</span>
            <span className="text-[var(--foreground-muted)] ml-1">vs previous period</span>
          </div>
        </motion.div>

        <motion.div variants={item} className="stat-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--foreground-muted)] uppercase tracking-wider">
              Average Retrieval
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
              <Zap className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-white">310 ms</p>
          <div className="mt-1 flex items-center gap-1 text-xs text-emerald-400">
            <TrendingUp className="h-3 w-3" />
            <span>-14% faster</span>
            <span className="text-[var(--foreground-muted)] ml-1">with pgvector HNSW</span>
          </div>
        </motion.div>

        <motion.div variants={item} className="stat-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--foreground-muted)] uppercase tracking-wider">
              Citation Accuracy
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-white">98.2%</p>
          <div className="mt-1 flex items-center gap-1 text-xs text-blue-400">
            <CheckCircle2 className="h-3 w-3" />
            <span>High confidence</span>
            <span className="text-[var(--foreground-muted)] ml-1">on grounded docs</span>
          </div>
        </motion.div>

        <motion.div variants={item} className="stat-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--foreground-muted)] uppercase tracking-wider">
              Tokens Consumed
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-white">4.8M</p>
          <div className="mt-1 flex items-center gap-1 text-xs text-purple-300">
            <span>48% Embeddings</span>
            <span className="text-[var(--foreground-muted)] ml-1">/ 52% Completions</span>
          </div>
        </motion.div>
      </motion.div>

      {/* ─── Query Activity Chart ─── */}
      <div className="glass-card rounded-2xl p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div>
            <h2 className="text-base font-semibold text-white">Query Volume by Day</h2>
            <p className="text-xs text-[var(--foreground-muted)]">
              Daily queries processed against your indexed knowledge bases
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5 text-blue-400">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500 shadow-glow" />
              <span>Queries</span>
            </div>
          </div>
        </div>

        {/* Visual Bar Chart */}
        <div className="grid grid-cols-7 gap-3 sm:gap-6 items-end h-48 pt-6 border-b border-[var(--border)] pb-3">
          {queryVolumeData.map((d) => {
            const heightPercent = Math.max(15, Math.round((d.queries / maxQueries) * 100));
            return (
              <div key={d.day} className="flex flex-col items-center gap-2 group h-full justify-end">
                <div className="text-[10px] text-[var(--foreground-muted)] opacity-0 group-hover:opacity-100 transition-opacity">
                  {d.queries}
                </div>
                <div
                  style={{ height: `${heightPercent}%` }}
                  className="w-full max-w-[48px] rounded-t-xl bg-gradient-to-t from-blue-600 via-blue-500 to-indigo-500 shadow-glow group-hover:brightness-125 transition-all"
                />
                <span className="text-xs font-medium text-[var(--foreground-secondary)]">
                  {d.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── Two Columns: Top Topics & Latency ─── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Queried Topics */}
        <div className="glass-card rounded-2xl p-6">
          <h2 className="text-base font-semibold text-white mb-1">Most Queried Topics</h2>
          <p className="text-xs text-[var(--foreground-muted)] mb-4">
            Common semantic clusters searched by users in this workspace
          </p>

          <div className="space-y-3">
            {topTopics.map((item, idx) => (
              <div
                key={item.topic}
                className="flex items-center justify-between rounded-xl bg-[var(--surface-hover)] p-3 hover:border hover:border-blue-500/20 transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-[var(--surface-active)] text-xs font-semibold text-blue-400">
                    {idx + 1}
                  </span>
                  <span className="truncate text-xs font-medium text-white">
                    {item.topic}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                  <span className="rounded bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-300">
                    {item.count} queries
                  </span>
                  <span className="text-[10px] text-emerald-400 font-medium">
                    {item.confidence}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Latency & Hardware Metrics */}
        <div className="glass-card rounded-2xl p-6">
          <h2 className="text-base font-semibold text-white mb-1">Latency Percentiles & Index Health</h2>
          <p className="text-xs text-[var(--foreground-muted)] mb-4">
            Response benchmarks across Supabase pgvector and LLM generation
          </p>

          <div className="space-y-3">
            {latencyBreakdown.map((row) => (
              <div
                key={row.metric}
                className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3"
              >
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 text-blue-400" />
                  <span className="text-xs font-medium text-white">{row.metric}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-white">{row.time}</span>
                  <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                    {row.status}
                  </span>
                </div>
              </div>
            ))}

            <div className="mt-4 rounded-xl border border-blue-500/20 bg-blue-500/5 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-400">
                <Cpu className="h-4 w-4" />
                <span>Supabase pgvector Optimization</span>
              </div>
              <p className="mt-1 text-xs text-[var(--foreground-secondary)] leading-relaxed">
                HNSW (Hierarchical Navigable Small World) index is active. Cache hit ratio is at 99.4%, ensuring fast query response times.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
