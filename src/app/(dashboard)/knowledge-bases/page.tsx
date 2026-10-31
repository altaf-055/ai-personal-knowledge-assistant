"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  Database,
  Plus,
  Search,
  Layers,
  FileText,
  Clock,
  Sparkles,
  RefreshCw,
  ExternalLink,
  MessageSquare,
  Shield,
  Settings,
  MoreVertical,
  CheckCircle2,
  FolderOpen,
  X,
  Sliders,
  Cpu,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface KnowledgeBase {
  id: string;
  name: string;
  description: string;
  category: string;
  docCount: number;
  tokens: string;
  model: string;
  status: "indexed" | "syncing" | "idle";
  lastSync: string;
  color: string;
}

const initialKnowledgeBases: KnowledgeBase[] = [
  {
    id: "kb-1",
    name: "Engineering & Architecture",
    description: "System designs, technical RFCs, API contracts, and infrastructure guides.",
    category: "Technical",
    docCount: 42,
    tokens: "1.8M tokens",
    model: "text-embedding-3-small",
    status: "indexed",
    lastSync: "12m ago",
    color: "from-blue-600 to-cyan-500",
  },
  {
    id: "kb-2",
    name: "Product Specs & Roadmaps",
    description: "PRDs, feature specifications, quarterly milestones, and user research findings.",
    category: "Product",
    docCount: 24,
    tokens: "640K tokens",
    model: "text-embedding-3-small",
    status: "indexed",
    lastSync: "2h ago",
    color: "from-purple-600 to-pink-500",
  },
  {
    id: "kb-3",
    name: "Security, Privacy & Compliance",
    description: "SOC2 compliance frameworks, data processing agreements, and privacy policies.",
    category: "Legal & Sec",
    docCount: 15,
    tokens: "910K tokens",
    model: "text-embedding-3-small",
    status: "indexed",
    lastSync: "1d ago",
    color: "from-emerald-600 to-teal-500",
  },
  {
    id: "kb-4",
    name: "Customer Support & FAQs",
    description: "Troubleshooting procedures, common customer inquiries, and escalation playbooks.",
    category: "Support",
    docCount: 38,
    tokens: "520K tokens",
    model: "text-embedding-3-small",
    status: "indexed",
    lastSync: "3h ago",
    color: "from-amber-600 to-orange-500",
  },
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 },
};

export default function KnowledgeBasesPage() {
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>(initialKnowledgeBases);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Technical");
  const [model, setModel] = useState("text-embedding-3-small");

  const categories = ["All", "Technical", "Product", "Legal & Sec", "Support"];

  const filteredKBs = knowledgeBases.filter((kb) => {
    const matchesCategory = selectedCategory === "All" || kb.category === selectedCategory;
    const matchesSearch =
      kb.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      kb.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newKb: KnowledgeBase = {
      id: `kb-${Date.now()}`,
      name,
      description: description || "Custom knowledge base with AI semantic retrieval.",
      category,
      docCount: 0,
      tokens: "0 tokens",
      model,
      status: "indexed",
      lastSync: "Just now",
      color: "from-blue-600 to-indigo-500",
    };

    setKnowledgeBases([newKb, ...knowledgeBases]);
    setName("");
    setDescription("");
    setModalOpen(false);
  };

  const handleSync = (id: string) => {
    setSyncingId(id);
    setTimeout(() => {
      setKnowledgeBases((prev) =>
        prev.map((kb) => (kb.id === id ? { ...kb, lastSync: "Just now" } : kb))
      );
      setSyncingId(null);
    }, 1500);
  };

  return (
    <div className="min-h-full p-6 lg:p-8 space-y-6">
      {/* ─── Header ─── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Database className="h-6 w-6 text-blue-400" />
            Knowledge Bases
          </h1>
          <p className="mt-1 text-sm text-[var(--foreground-secondary)]">
            Organize documents into dedicated vector namespaces for precise AI semantic search.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-glow hover:bg-blue-500 transition-all active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          New Knowledge Base
        </button>
      </div>

      {/* ─── Search & Category Filter ─── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search knowledge bases..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 py-2 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap",
                selectedCategory === cat
                  ? "bg-blue-600 text-white shadow-glow"
                  : "bg-[var(--surface)] text-[var(--foreground-muted)] hover:text-white hover:bg-[var(--surface-hover)] border border-[var(--border)]"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Knowledge Bases Grid ─── */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 gap-5 md:grid-cols-2"
      >
        {filteredKBs.map((kb) => (
          <motion.div
            key={kb.id}
            variants={item}
            className="glass-card glass-card-hover group relative flex flex-col justify-between rounded-2xl p-6 transition-all"
          >
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-glow",
                      kb.color
                    )}
                  >
                    <Layers className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-white group-hover:text-blue-300 transition-colors">
                      {kb.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="rounded bg-[var(--surface-active)] px-2 py-0.5 text-[10px] font-medium text-blue-300">
                        {kb.category}
                      </span>
                      <span className="text-[11px] text-[var(--foreground-muted)] flex items-center gap-1">
                        <Cpu className="h-3 w-3" />
                        {kb.model}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleSync(kb.id)}
                  disabled={syncingId === kb.id}
                  className="rounded-lg p-2 text-[var(--foreground-muted)] hover:text-blue-400 hover:bg-[var(--surface-hover)] transition-colors"
                  title="Re-sync vectors"
                >
                  <RefreshCw
                    className={cn(
                      "h-4 w-4",
                      syncingId === kb.id && "animate-spin text-blue-400"
                    )}
                  />
                </button>
              </div>

              {/* Description */}
              <p className="mt-4 text-xs leading-relaxed text-[var(--foreground-secondary)] line-clamp-2">
                {kb.description}
              </p>

              {/* Stats pill list */}
              <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[var(--border)] py-3">
                <div>
                  <p className="text-[10px] text-[var(--foreground-muted)] uppercase tracking-wider">
                    Documents
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-blue-400" />
                    {kb.docCount}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--foreground-muted)] uppercase tracking-wider">
                    Tokens
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                    {kb.tokens}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--foreground-muted)] uppercase tracking-wider">
                    Last Synced
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-emerald-400" />
                    {kb.lastSync}
                  </p>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="mt-5 flex items-center justify-between pt-2">
              <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Indexed & Queryable</span>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/documents"
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground-secondary)] hover:text-white hover:border-[var(--border-hover)] transition-colors"
                >
                  Manage Docs
                </Link>
                <Link
                  href="/chat"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600/10 border border-blue-500/20 px-3 py-1.5 text-xs font-medium text-blue-400 hover:bg-blue-600 hover:text-white transition-all"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Chat
                </Link>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* ─── Create Knowledge Base Modal ─── */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-elevated"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/20">
                    <Database className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-white">Create Knowledge Base</h2>
                    <p className="text-xs text-[var(--foreground-muted)]">
                      Create an isolated Supabase pgvector namespace
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-1 text-[var(--foreground-muted)] hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreate} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1">
                    Knowledge Base Name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Sales Playbooks & Customer Success"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Technical">Technical</option>
                    <option value="Product">Product</option>
                    <option value="Legal & Sec">Legal & Sec</option>
                    <option value="Support">Support</option>
                    <option value="Operations">Operations</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1">
                    Embedding Model
                  </label>
                  <select
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="text-embedding-3-small">OpenAI text-embedding-3-small (1536 dim)</option>
                    <option value="text-embedding-3-large">OpenAI text-embedding-3-large (3072 dim)</option>
                    <option value="text-embedding-004">Google text-embedding-004 (768 dim)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What kind of documents and data does this knowledge base contain?"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--foreground-secondary)] hover:bg-[var(--surface-hover)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white shadow-glow hover:bg-blue-500 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Create Knowledge Base
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
