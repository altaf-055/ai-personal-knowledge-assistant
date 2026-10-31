"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Settings,
  Brain,
  Database,
  Key,
  Users,
  Shield,
  Check,
  Copy,
  Save,
  Sparkles,
  Sliders,
  CheckCircle2,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = "general" | "ai" | "database" | "api-keys" | "team";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("general");
  const [savedToast, setSavedToast] = useState(false);

  // General Settings State
  const [workspaceName, setWorkspaceName] = useState("Default Workspace");
  const [workspaceSlug, setWorkspaceSlug] = useState("default-workspace");
  const [timezone, setTimezone] = useState("UTC");

  // AI Settings State
  const [model, setModel] = useState("gpt-4o");
  const [temperature, setTemperature] = useState(0.2);
  const [topK, setTopK] = useState(5);
  const [similarityThreshold, setSimilarityThreshold] = useState(0.72);

  // API Keys state
  const [showKey, setShowKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const copyApiKey = () => {
    // API key is managed via .env.local; placeholder shown for display only
    navigator.clipboard.writeText("sk-or-••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••");
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  return (
    <div className="min-h-full p-6 lg:p-8 space-y-6 max-w-5xl">
      {/* ─── Header ─── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Settings className="h-6 w-6 text-blue-400" />
            Workspace Settings
          </h1>
          <p className="mt-1 text-sm text-[var(--foreground-secondary)]">
            Configure AI models, vector retrieval thresholds, Supabase connections, and team permissions.
          </p>
        </div>

        {savedToast && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Settings saved successfully!
          </div>
        )}
      </div>

      {/* ─── Tabs Navigation ─── */}
      <div className="flex items-center gap-2 border-b border-[var(--border)] pb-2 overflow-x-auto">
        {[
          { id: "general", label: "General", icon: Settings },
          { id: "ai", label: "AI & Retrieval", icon: Brain },
          { id: "database", label: "Supabase & Vectors", icon: Database },
          { id: "api-keys", label: "API Keys", icon: Key },
          { id: "team", label: "Team Members", icon: Users },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as Tab)}
              className={cn(
                "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-all whitespace-nowrap",
                isActive
                  ? "bg-blue-600 text-white shadow-glow"
                  : "text-[var(--foreground-muted)] hover:text-white hover:bg-[var(--surface)]"
              )}
            >
              <tab.icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ─── Tab 1: General ─── */}
      {activeTab === "general" && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">General Information</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1">
                  Workspace Name
                </label>
                <input
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1">
                  Workspace URL Slug
                </label>
                <div className="flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                  <span className="text-xs text-[var(--foreground-muted)] mr-1">app.knowledge.ai/</span>
                  <input
                    value={workspaceSlug}
                    onChange={(e) => setWorkspaceSlug(e.target.value)}
                    className="w-full bg-transparent text-xs text-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1">
                Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full max-w-sm rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="UTC">UTC (Coordinated Universal Time)</option>
                <option value="EST">EST (Eastern Standard Time)</option>
                <option value="PST">PST (Pacific Standard Time)</option>
                <option value="IST">IST (Indian Standard Time)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white shadow-glow hover:bg-blue-500"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </button>
        </form>
      )}

      {/* ─── Tab 2: AI & Retrieval ─── */}
      {activeTab === "ai" && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="glass-card rounded-2xl p-6 space-y-6">
            <div>
              <h2 className="text-base font-semibold text-white">AI Inference & Semantic Retrieval</h2>
              <p className="text-xs text-[var(--foreground-muted)] mt-0.5">
                Configure your Large Language Model and vector retrieval density.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1">
                  Primary LLM Provider
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="gpt-4o">OpenAI GPT-4o (Recommended - Multimodal & High accuracy)</option>
                  <option value="claude-3-5-sonnet">Anthropic Claude 3.5 Sonnet (Superior document analysis)</option>
                  <option value="gemini-1-5-pro">Google Gemini 1.5 Pro (Large context window)</option>
                  <option value="gemini-1-5-flash">Google Gemini 1.5 Flash (Ultra fast)</option>
                </select>
              </div>

              {/* Temperature */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1 max-w-md">
                  <span className="font-medium text-[var(--foreground-secondary)]">Temperature</span>
                  <span className="font-mono text-blue-400">{temperature}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full max-w-md accent-blue-500 cursor-pointer"
                />
                <p className="text-[11px] text-[var(--foreground-muted)] mt-1">
                  Lower values (0.1 - 0.3) provide more factual and grounded answers based strictly on citations.
                </p>
              </div>

              {/* Top K */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1 max-w-md">
                  <span className="font-medium text-[var(--foreground-secondary)]">Top-K Retrieved Chunks</span>
                  <span className="font-mono text-blue-400">{topK} chunks</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="15"
                  step="1"
                  value={topK}
                  onChange={(e) => setTopK(parseInt(e.target.value))}
                  className="w-full max-w-md accent-blue-500 cursor-pointer"
                />
              </div>

              {/* Similarity Threshold */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1 max-w-md">
                  <span className="font-medium text-[var(--foreground-secondary)]">Cosine Similarity Threshold</span>
                  <span className="font-mono text-blue-400">{similarityThreshold}</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="0.95"
                  step="0.01"
                  value={similarityThreshold}
                  onChange={(e) => setSimilarityThreshold(parseFloat(e.target.value))}
                  className="w-full max-w-md accent-blue-500 cursor-pointer"
                />
                <p className="text-[11px] text-[var(--foreground-muted)] mt-1">
                  Chunks with cosine similarity below this score are discarded to avoid hallucinations.
                </p>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white shadow-glow hover:bg-blue-500"
          >
            <Save className="h-3.5 w-3.5" />
            Save AI Parameters
          </button>
        </form>
      )}

      {/* ─── Tab 3: Database & Supabase ─── */}
      {activeTab === "database" && (
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">Supabase pgvector Backend</h2>
                <p className="text-xs text-[var(--foreground-muted)]">
                  Vector database hosting document embeddings, chunks, and sessions.
                </p>
              </div>
              <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-xs font-medium text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Connected
              </span>
            </div>

            <div className="space-y-3 pt-2">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <span className="text-[10px] text-[var(--foreground-muted)] uppercase tracking-wider">
                  Supabase Project URL
                </span>
                <p className="mt-0.5 font-mono text-xs text-white">
                  https://zoemvnjfndnodhxwrzky.supabase.co
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                  <span className="text-[10px] text-[var(--foreground-muted)] uppercase tracking-wider">
                    Vector Extension
                  </span>
                  <p className="mt-0.5 text-xs font-medium text-emerald-400">
                    pgvector v0.8.0 enabled
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                  <span className="text-[10px] text-[var(--foreground-muted)] uppercase tracking-wider">
                    Index Type
                  </span>
                  <p className="mt-0.5 text-xs font-medium text-blue-400">
                    HNSW (m=16, ef_construction=64)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Tab 4: API Keys ─── */}
      {activeTab === "api-keys" && (
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">API Keys & Credentials</h2>
            <p className="text-xs text-[var(--foreground-muted)]">
              Manage your connection keys for OpenAI, Google Gemini, and Supabase.
            </p>

            <div className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1">
                  OpenAI API Key
                </label>
                <div className="flex items-center gap-2 max-w-xl">
                  <div className="flex flex-1 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-white">
                    {showKey
                      ? ""
                      : "••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••"}
                  </div>
                  <button
                    onClick={() => setShowKey(!showKey)}
                    className="rounded-xl border border-[var(--border)] p-2 text-[var(--foreground-muted)] hover:text-white"
                    title={showKey ? "Hide key" : "Show key"}
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={copyApiKey}
                    className="rounded-xl border border-[var(--border)] p-2 text-[var(--foreground-muted)] hover:text-white"
                    title="Copy key"
                  >
                    {copiedKey ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Tab 5: Team Members ─── */}
      {activeTab === "team" && (
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">Team Members & Collaborators</h2>
                <p className="text-xs text-[var(--foreground-muted)]">
                  Invite teammates to contribute documents or query your knowledge base.
                </p>
              </div>
              <button className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-medium text-white shadow-glow hover:bg-blue-500">
                <UserPlus className="h-3.5 w-3.5" />
                Invite Member
              </button>
            </div>

            <div className="space-y-2 pt-2">
              {[
                { name: "Altaf (You)", email: "user@knowledgeai.io", role: "Owner" },
                { name: "Sarah Chen", email: "sarah@knowledgeai.io", role: "Admin" },
                { name: "Alex Rivera", email: "alex@knowledgeai.io", role: "Editor" },
              ].map((member) => (
                <div
                  key={member.email}
                  className="flex items-center justify-between rounded-xl bg-[var(--surface-hover)] p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-bold text-white">
                      {member.name[0]}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">{member.name}</p>
                      <p className="text-[11px] text-[var(--foreground-muted)]">{member.email}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-blue-400">
                    {member.role}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
