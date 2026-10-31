"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Copy,
  Check,
  Bot,
  User,
  RotateCcw,
  Shield,
  FileText,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface ParsedSource {
  filename: string;
  page?: string | null;
  relevance?: string | null;
}

export interface ChatMessageProps {
  id?: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt?: string;
  isStreaming?: boolean;
  onRegenerate?: () => void;
  sources?: ParsedSource[];
}

/* ─── Confidence Badge ─── */
export function ConfidenceBadge({ content }: { content: string }) {
  const match = content.match(/###\s*Confidence\s*\n+(\w+)/i);
  if (!match) return null;
  const level = match[1].toLowerCase();
  const colors: Record<string, string> = {
    high: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    medium: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    low: "text-rose-400 bg-rose-500/10 border-rose-500/20",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
        colors[level] || colors.medium
      )}
    >
      <Shield className="h-2.5 w-2.5" />
      {match[1]} Confidence
    </span>
  );
}

/* ─── Helper to parse sources and page numbers ─── */
export function extractSources(content: string): ParsedSource[] {
  const sources: ParsedSource[] = [];

  // 1. Check for standard ### Evidence block
  const evidenceMatch = content.match(
    /###\s*Evidence\s*\n([\s\S]*?)(?=###|$)/i
  );
  if (evidenceMatch) {
    const rawBlocks = evidenceMatch[1]
      .split(/\n(?=-\s*Source:)/i)
      .map((b) => b.trim())
      .filter(Boolean);

    for (const block of rawBlocks) {
      const sourceLineMatch = block.match(/(?:-\s*)?Source:\s*([^\n\r]+)/i);
      if (!sourceLineMatch) continue;

      const rawSource = sourceLineMatch[1].trim();
      const relevanceMatch = block.match(/Relevance:\s*([^\n\r]+)/i);
      const relevance = relevanceMatch ? relevanceMatch[1].trim() : null;

      // Match Page pattern like: "Page 3", "(Page 3)", ", Page 3", "p. 3", "pg 3"
      const pageMatch = rawSource.match(
        /(?:,\s*)?(?:\(|\s+)?(?:Page|p\.?|pg\.?)\s*(\d+)(?:\))?/i
      );
      let filename = rawSource;
      let page: string | null = null;

      if (pageMatch) {
        page = pageMatch[1];
        filename = rawSource
          .replace(pageMatch[0], "")
          .trim()
          .replace(/[,\(\)]+$/, "")
          .trim();
      }

      if (filename) {
        sources.push({ filename, page, relevance });
      }
    }
  }

  // 2. Fallback: Direct "Sources: project.pdf Page 3" or "📄 Sources: ..." pattern
  if (sources.length === 0) {
    const directSourcesMatch = content.match(
      /(?:📄\s*)?Sources?:\s*([^\n\r]+)/i
    );
    if (directSourcesMatch) {
      const raw = directSourcesMatch[1].trim();
      const parts = raw.split(/[,;]\s*/);
      for (const part of parts) {
        const pageMatch = part.match(
          /(?:,\s*)?(?:\(|\s+)?(?:Page|p\.?|pg\.?)\s*(\d+)(?:\))?/i
        );
        let filename = part;
        let page: string | null = null;
        if (pageMatch) {
          page = pageMatch[1];
          filename = part
            .replace(pageMatch[0], "")
            .trim()
            .replace(/[,\(\)]+$/, "")
            .trim();
        }
        if (filename) {
          sources.push({ filename, page });
        }
      }
    }
  }

  return sources;
}

/* ─── Source Citations Component ─── */
export function SourceCitationsView({
  sources,
}: {
  sources: ParsedSource[];
}) {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-4 pt-3.5 border-t border-white/[0.08]">
      <div className="flex items-center gap-1.5 mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
        <FileText className="h-3.5 w-3.5 text-blue-400" />
        <span>Sources</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {sources.map((src, i) => (
          <div
            key={i}
            className="group relative flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] hover:border-blue-500/30 px-3 py-1.5 text-xs transition-all shadow-sm"
          >
            <span className="text-sm select-none">📄</span>
            <span className="font-medium text-zinc-200">{src.filename}</span>
            {src.page && (
              <span className="inline-flex items-center rounded-md bg-blue-500/15 border border-blue-500/30 px-1.5 py-0.5 text-[10.5px] font-semibold text-blue-300">
                Page {src.page}
              </span>
            )}
            {src.relevance && (
              <span className="hidden sm:inline-block text-[11px] text-zinc-400 max-w-xs truncate border-l border-white/[0.08] pl-2 ml-0.5">
                {src.relevance}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Code Block with Copy ─── */
function CodeBlock({
  language,
  value,
}: {
  language?: string;
  value: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0c0c14] shadow-md">
      <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.02] px-3.5 py-1.5 text-xs text-zinc-400">
        <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
          {language || "code"}
        </span>
        <button
          onClick={handleCopyCode}
          className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-zinc-200">
        <code>{value}</code>
      </pre>
    </div>
  );
}

/* ─── Typing Indicator Component ─── */
export function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex w-full justify-start my-4 sm:my-6"
    >
      <div className="flex items-start gap-3 max-w-[92%] sm:max-w-[85%] md:max-w-[80%]">
        {/* Glowing AI Avatar */}
        <div className="flex h-8 w-8 sm:h-9 sm:w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 text-white shadow-[0_0_15px_rgba(59,130,246,0.25)] border border-blue-400/30">
          <Bot className="h-4 w-4 animate-pulse" />
        </div>

        {/* Assistant Card with bouncing dots */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#13131f]/90 backdrop-blur-md p-4 sm:p-5 shadow-xl shadow-black/30 w-full min-w-[260px] sm:min-w-[320px]">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-semibold text-white">Knowledge AI</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 text-[10px] font-medium text-blue-300">
              <Sparkles className="h-2.5 w-2.5" />
              Grounded RAG
            </span>
          </div>

          <div className="flex items-center gap-2 py-1">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.3s]" />
              <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
              <span className="h-2 w-2 rounded-full bg-purple-500 animate-bounce" />
            </div>
            <span className="text-xs text-zinc-400 ml-2 animate-pulse font-medium">
              Searching documents & synthesizing answer...
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Main ChatMessage Component ─── */
export default function ChatMessage({
  role,
  content,
  createdAt,
  isStreaming = false,
  onRegenerate,
  sources: propSources,
}: ChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const isAssistant = role === "assistant";

  const handleCopy = async () => {
    try {
      // Copy the clean content without thinking tags
      const cleanText = content.replace(/<think>[\s\S]*?(?:<\/think>|$)/, "").trim();
      await navigator.clipboard.writeText(cleanText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const formattedTime = createdAt
    ? new Date(createdAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  // Extract reasoning thoughts if model returns <think> block
  const { thoughts, answer } = React.useMemo(() => {
    if (!isAssistant) return { thoughts: null, answer: content };
    const match = content.match(/<think>([\s\S]*?)(?:<\/think>|$)/);
    if (!match) return { thoughts: null, answer: content };

    const parsedThoughts = match[1].trim();
    const cleanAnswer = content.replace(/<think>[\s\S]*?(?:<\/think>|$)/, "").trim();
    return {
      thoughts: parsedThoughts || null,
      answer: cleanAnswer || (parsedThoughts ? "Thinking..." : content),
    };
  }, [content, isAssistant]);

  // Extract sources: use prop sources if given, else parse from text
  const sources = React.useMemo(() => {
    if (propSources && propSources.length > 0) return propSources;
    if (!isAssistant) return [];
    return extractSources(answer);
  }, [answer, isAssistant, propSources]);

  // Strip evidence & confidence from displayed markdown answer for clean reading
  const renderedAnswer = React.useMemo(() => {
    if (!isAssistant) return content;
    return answer
      .replace(/###\s*Evidence[\s\S]*?(?=###|$)/i, "")
      .replace(/###\s*Confidence[\s\S]*/i, "")
      .trim();
  }, [answer, content, isAssistant]);

  /* ────────────────────────────────────────────────────────
     USER MESSAGE: RIGHT ALIGNED, BLUE GRADIENT BUBBLE
     ──────────────────────────────────────────────────────── */
  if (!isAssistant) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="flex w-full justify-end my-3 sm:my-4"
      >
        <div className="flex items-end gap-2.5 max-w-[85%] sm:max-w-[75%] md:max-w-[65%]">
          {/* User Chat Bubble */}
          <div className="group relative flex flex-col items-end">
            <div className="rounded-2xl rounded-tr-sm bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 px-4 py-3 sm:px-5 sm:py-3.5 text-white shadow-lg shadow-blue-600/15 border border-blue-400/20">
              <p className="whitespace-pre-wrap text-sm sm:text-[14.5px] leading-relaxed font-normal selection:bg-white/20">
                {content}
              </p>
            </div>

            {/* Subtle timestamp */}
            {formattedTime && (
              <span className="mt-1 text-[10.5px] text-zinc-400 px-1 select-none">
                {formattedTime}
              </span>
            )}
          </div>

          {/* User Avatar on RIGHT */}
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 ring-2 ring-blue-400/30 text-white shadow-md shadow-blue-500/20">
            <User className="h-4 w-4" />
          </div>
        </div>
      </motion.div>
    );
  }

  /* ────────────────────────────────────────────────────────
     ASSISTANT MESSAGE: LEFT ALIGNED, DARK GRAY GLASS CARD
     ──────────────────────────────────────────────────────── */
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
      className="flex w-full justify-start my-3 sm:my-5"
    >
      <div className="flex items-start gap-3 max-w-[95%] sm:max-w-[88%] md:max-w-[82%] w-full">
        {/* AI Avatar on LEFT */}
        <div className="flex h-8 w-8 sm:h-9 sm:w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 text-white shadow-[0_0_15px_rgba(59,130,246,0.25)] border border-blue-400/30">
          <Bot className="h-4 w-4" />
        </div>

        {/* Dark Gray Glass Card */}
        <div className="group relative flex-1 min-w-0 rounded-2xl border border-white/[0.08] bg-[#13131f]/90 backdrop-blur-md p-4 sm:p-5 shadow-xl shadow-black/30 text-zinc-100">
          {/* Top Card Header */}
          <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-white/[0.06]">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-semibold text-white">
                Knowledge AI
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 text-[10px] font-medium text-blue-300">
                <Sparkles className="h-2.5 w-2.5" />
                Assistant
              </span>
              {formattedTime && (
                <span className="text-[11px] text-zinc-400 select-none">
                  {formattedTime}
                </span>
              )}
              <ConfidenceBadge content={answer} />
            </div>

            {/* Quick Action Buttons in Header */}
            <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 rounded-md p-1.5 text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors text-xs"
                title="Copy answer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-[11px] text-emerald-400 hidden sm:inline">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span className="text-[11px] hidden sm:inline">Copy</span>
                  </>
                )}
              </button>

              {onRegenerate && (
                <button
                  onClick={onRegenerate}
                  className="flex items-center gap-1 rounded-md p-1.5 text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors text-xs"
                  title="Regenerate response"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="text-[11px] hidden sm:inline">Regenerate</span>
                </button>
              )}
            </div>
          </div>

          {/* Reasoning / Chain of Thought Accordion */}
          {thoughts && (
            <details className="mb-3.5 rounded-xl border border-white/[0.08] bg-black/30 p-3 text-xs text-zinc-400 transition-all">
              <summary className="cursor-pointer select-none font-medium text-zinc-300 hover:text-white transition-colors">
                💭 Reasoning & Context Synthesis
              </summary>
              <div className="mt-2.5 whitespace-pre-wrap font-mono text-[11.5px] leading-relaxed text-zinc-400 border-t border-white/[0.06] pt-2">
                {thoughts}
              </div>
            </details>
          )}

          {/* Answer Markdown Body */}
          <div className="prose prose-invert max-w-none text-sm sm:text-[14.5px] leading-relaxed text-zinc-200">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                p: ({ children }) => (
                  <p className="mb-3 last:mb-0 leading-relaxed text-zinc-200">
                    {children}
                  </p>
                ),
                ul: ({ children }) => (
                  <ul className="my-2.5 list-disc space-y-1.5 pl-5 text-zinc-200">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="my-2.5 list-decimal space-y-1.5 pl-5 text-zinc-200">
                    {children}
                  </ol>
                ),
                li: ({ children }) => (
                  <li className="text-zinc-200 leading-relaxed">{children}</li>
                ),
                h1: ({ children }) => (
                  <h1 className="mt-4 mb-2 text-lg font-bold text-white tracking-tight">
                    {children}
                  </h1>
                ),
                h2: ({ children }) => (
                  <h2 className="mt-4 mb-2 text-base font-semibold text-white tracking-tight">
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="mt-3 mb-1.5 text-sm font-semibold text-white">
                    {children}
                  </h3>
                ),
                table: ({ children }) => (
                  <div className="my-3 overflow-x-auto rounded-xl border border-white/[0.08] bg-black/20">
                    <table className="min-w-full divide-y divide-white/[0.08] text-xs sm:text-sm">
                      {children}
                    </table>
                  </div>
                ),
                thead: ({ children }) => (
                  <thead className="bg-white/[0.04] text-zinc-200 font-semibold">
                    {children}
                  </thead>
                ),
                tbody: ({ children }) => (
                  <tbody className="divide-y divide-white/[0.04]">{children}</tbody>
                ),
                tr: ({ children }) => (
                  <tr className="hover:bg-white/[0.02] transition-colors">{children}</tr>
                ),
                th: ({ children }) => (
                  <th className="px-3.5 py-2 text-left font-semibold">{children}</th>
                ),
                td: ({ children }) => (
                  <td className="px-3.5 py-2 text-zinc-300">{children}</td>
                ),
                code: ({ children, className }) => {
                  const isInline = !className;
                  if (isInline) {
                    return (
                      <code className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-xs text-blue-300 border border-white/[0.04]">
                        {children}
                      </code>
                    );
                  }
                  const match = /language-(\w+)/.exec(className || "");
                  const language = match ? match[1] : undefined;
                  return (
                    <CodeBlock
                      language={language}
                      value={String(children).replace(/\n$/, "")}
                    />
                  );
                },
                blockquote: ({ children }) => (
                  <blockquote className="my-3 border-l-2 border-blue-500/60 pl-3.5 italic text-zinc-300 bg-blue-500/[0.03] py-1 rounded-r-lg">
                    {children}
                  </blockquote>
                ),
              }}
            >
              {renderedAnswer}
            </ReactMarkdown>

            {/* Streaming Cursor */}
            {isStreaming && (
              <span className="inline-block h-4 w-1.5 ml-1 bg-blue-400 animate-pulse align-middle" />
            )}
          </div>

          {/* Sources Section */}
          <SourceCitationsView sources={sources} />

          {/* Bottom Card Action Bar */}
          <div className="mt-4 pt-3 flex items-center justify-between border-t border-white/[0.06] text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
                title="Copy full answer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-medium">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              {onRegenerate && (
                <button
                  onClick={onRegenerate}
                  className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
                  title="Regenerate this response"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Regenerate</span>
                </button>
              )}
            </div>

            {/* Helpful Feedback (Like ChatGPT / Claude) */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setFeedback(feedback === "up" ? null : "up")}
                className={cn(
                  "p-1.5 rounded hover:bg-white/[0.06] transition-colors",
                  feedback === "up" ? "text-emerald-400" : "text-zinc-500 hover:text-zinc-300"
                )}
                title="Good response"
              >
                <ThumbsUp className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setFeedback(feedback === "down" ? null : "down")}
                className={cn(
                  "p-1.5 rounded hover:bg-white/[0.06] transition-colors",
                  feedback === "down" ? "text-rose-400" : "text-zinc-500 hover:text-zinc-300"
                )}
                title="Poor response"
              >
                <ThumbsDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
