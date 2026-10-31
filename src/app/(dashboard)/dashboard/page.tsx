"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  FileText,
  MessageSquare,
  HardDrive,
  Zap,
  ArrowUpRight,
  Upload,
  Brain,
  Clock,
  Sparkles,
  TrendingUp,
  Plus,
  Database,
} from "lucide-react";
import { formatBytes, formatRelativeTime } from "@/lib/utils";
import type { Document, Conversation } from "@/types";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

export default function DashboardPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/documents").then((r) => r.json()),
      fetch("/api/conversations").then((r) => r.json()),
    ])
      .then(([docData, convData]) => {
        setDocuments(docData.documents || []);
        setConversations(convData.conversations || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const totalStorage = documents.reduce((sum, d) => sum + (d.size || 0), 0);

  const stats = [
    {
      label: "Total Documents",
      value: documents.length,
      icon: FileText,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      trend: "+12%",
    },
    {
      label: "Total Queries",
      value: conversations.length,
      icon: MessageSquare,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
      trend: "+8%",
    },
    {
      label: "Storage Used",
      value: formatBytes(totalStorage),
      icon: HardDrive,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      trend: "+3%",
    },
    {
      label: "Avg Response",
      value: "1.2s",
      icon: Zap,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
      trend: "-15%",
    },
  ];

  const quickActions = [
    {
      label: "Upload Document",
      description: "Add PDFs, DOCX, and more",
      icon: Upload,
      href: "/documents",
      gradient: "from-blue-600 to-blue-500",
    },
    {
      label: "Ask AI",
      description: "Ask your knowledge base",
      icon: Brain,
      href: "/chat",
      gradient: "from-purple-600 to-purple-500",
    },
    {
      label: "Create Knowledge Base",
      description: "Group & index documents",
      icon: Database,
      href: "/knowledge-bases",
      gradient: "from-emerald-600 to-emerald-500",
    },
  ];

  return (
    <div className="min-h-full p-6 lg:p-8">
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="mx-auto max-w-6xl space-y-8"
      >
        {/* ─── Welcome ─── */}
        <motion.div variants={item} className="space-y-1">
          <h1 className="text-2xl font-bold text-white">
            Welcome back{" "}
            <span className="inline-block animate-pulse-glow">👋</span>
          </h1>
          <p className="text-sm text-[var(--foreground-secondary)]">
            Here&apos;s an overview of your knowledge base and recent activity.
          </p>
        </motion.div>

        {/* ─── Stats ─── */}
        <motion.div
          variants={item}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="stat-card group hover:border-[var(--border-hover)] transition-all"
            >
              <div className="relative flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-[var(--foreground-muted)] uppercase tracking-wider">
                    {stat.label}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {loading ? (
                      <span className="inline-block h-7 w-16 rounded shimmer" />
                    ) : (
                      stat.value
                    )}
                  </p>
                  <div className="mt-1 flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 text-emerald-400" />
                    <span className="text-xs text-emerald-400">
                      {stat.trend}
                    </span>
                    <span className="text-xs text-[var(--foreground-muted)]">
                      vs last month
                    </span>
                  </div>
                </div>
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.bg}`}
                >
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </div>
            </div>
          ))}
        </motion.div>

        {/* ─── Quick Actions ─── */}
        <motion.div variants={item}>
          <h2 className="mb-4 text-sm font-semibold text-[var(--foreground-secondary)] uppercase tracking-wider">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {quickActions.map((action) => (
              <Link
                key={action.label}
                href={action.href}
                className="glass-card glass-card-hover group flex items-center gap-4 p-4 transition-all"
              >
                <div
                  className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${action.gradient} shadow-glow`}
                >
                  <action.icon className="h-5 w-5 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white group-hover:text-blue-300 transition-colors">
                    {action.label}
                  </p>
                  <p className="text-xs text-[var(--foreground-muted)]">
                    {action.description}
                  </p>
                </div>
                <ArrowUpRight className="ml-auto h-4 w-4 text-[var(--foreground-muted)] opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            ))}
          </div>
        </motion.div>

        {/* ─── Recent Uploads & Conversations ─── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Recent Uploads */}
          <motion.div variants={item}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-[var(--foreground-secondary)] uppercase tracking-wider">
                Recent Uploads
              </h2>
              <Link
                href="/documents"
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                View all →
              </Link>
            </div>
            <div className="glass-card overflow-hidden divide-y divide-[var(--border)]">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-4">
                    <div className="h-10 w-10 rounded-lg shimmer bg-[var(--surface-hover)]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-32 rounded shimmer bg-[var(--surface-hover)]" />
                      <div className="h-3 w-20 rounded shimmer bg-[var(--surface-hover)]" />
                    </div>
                  </div>
                ))
              ) : documents.length === 0 ? (
                <div className="flex flex-col items-center gap-3 p-8 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10">
                    <Upload className="h-6 w-6 text-blue-400" />
                  </div>
                  <p className="text-sm text-[var(--foreground-secondary)]">
                    No documents yet
                  </p>
                  <Link
                    href="/documents"
                    className="text-xs text-blue-400 hover:text-blue-300"
                  >
                    Upload your first document →
                  </Link>
                </div>
              ) : (
                documents.slice(0, 5).map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center gap-3 p-3.5 hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-lg">
                      {doc.type?.includes("pdf")
                        ? "📄"
                        : doc.type?.includes("word") || doc.type?.includes("docx") || doc.type?.includes("openxmlformats")
                        ? "📝"
                        : "📃"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">
                        {doc.name}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-[var(--foreground-muted)]">
                        <span>{formatBytes(doc.size)}</span>
                        <span>·</span>
                        <span>{formatRelativeTime(doc.created_at)}</span>
                      </div>
                    </div>
                    <div className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                      Indexed
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>

          {/* Recent Conversations */}
          <motion.div variants={item}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-[var(--foreground-secondary)] uppercase tracking-wider">
                Recent Conversations
              </h2>
              <Link
                href="/chat"
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                View all →
              </Link>
            </div>
            <div className="glass-card overflow-hidden divide-y divide-[var(--border)]">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-4">
                    <div className="h-10 w-10 rounded-lg shimmer bg-[var(--surface-hover)]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-40 rounded shimmer bg-[var(--surface-hover)]" />
                      <div className="h-3 w-24 rounded shimmer bg-[var(--surface-hover)]" />
                    </div>
                  </div>
                ))
              ) : conversations.length === 0 ? (
                <div className="flex flex-col items-center gap-3 p-8 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10">
                    <MessageSquare className="h-6 w-6 text-purple-400" />
                  </div>
                  <p className="text-sm text-[var(--foreground-secondary)]">
                    No conversations yet
                  </p>
                  <Link
                    href="/chat"
                    className="text-xs text-purple-400 hover:text-purple-300"
                  >
                    Start your first chat →
                  </Link>
                </div>
              ) : (
                conversations.slice(0, 5).map((conv) => (
                  <Link
                    key={conv.id}
                    href="/chat"
                    className="flex items-center gap-3 p-3.5 hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10">
                      <MessageSquare className="h-4.5 w-4.5 text-purple-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">
                        {conv.title}
                      </p>
                      <p className="text-xs text-[var(--foreground-muted)]">
                        {formatRelativeTime(conv.updated_at)}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </motion.div>
        </div>

        {/* ─── AI Insight Banner ─── */}
        <motion.div variants={item}>
          <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-gradient-to-r from-blue-950/50 via-[var(--surface)] to-purple-950/50 p-6">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5" />
            <div className="relative flex items-center gap-4">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-glow">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">
                  AI-Powered Insights
                </h3>
                <p className="mt-0.5 text-xs text-[var(--foreground-secondary)]">
                  Upload more documents to unlock cross-document analysis,
                  automated summaries, and knowledge graph visualization.
                </p>
              </div>
              <Link
                href="/documents"
                className="ml-auto flex-shrink-0 rounded-lg bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/15 transition-colors"
              >
                Get Started
              </Link>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
