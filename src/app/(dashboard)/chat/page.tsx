"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Sparkles,
  Loader2,
  MessageSquare,
  Plus,
  Trash2,
  PanelLeftClose,
  PanelLeft,
  ArrowDown,
  RotateCcw,
  BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Message, Conversation } from "@/types";
import ChatMessage, { TypingIndicator } from "@/components/ChatMessage";

export default function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingConv, setIsLoadingConv] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [userScrolledUp, setUserScrolledUp] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll handler
  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({
      behavior: smooth ? "smooth" : "auto",
    });
    setUserScrolledUp(false);
    setShowScrollBottom(false);
  }, []);

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const distanceFromBottom = scrollHeight - (scrollTop + clientHeight);
    const isUp = distanceFromBottom > 120;
    setUserScrolledUp(isUp);
    setShowScrollBottom(isUp);
  };

  useEffect(() => {
    if (!userScrolledUp) {
      scrollToBottom(false);
    }
  }, [messages, isLoading, userScrolledUp, scrollToBottom]);

  useEffect(() => {
    fetchConversations();
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        160
      )}px`;
    }
  }, [input]);

  const fetchConversations = async () => {
    try {
      setIsLoadingConv(true);
      const res = await fetch("/api/conversations");
      if (res.ok) {
        const data = await res.json();
        setConversations(data.conversations || []);
      }
    } catch (err) {
      console.error("Failed to load conversations:", err);
    } finally {
      setIsLoadingConv(false);
    }
  };

  const loadConversation = async (id: string) => {
    setActiveConversationId(id);
    try {
      const res = await fetch(`/api/conversations/${id}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        setUserScrolledUp(false);
        setTimeout(() => scrollToBottom(false), 50);
      }
    } catch (err) {
      console.error("Failed to load conversation messages:", err);
    }
  };

  const handleNewConversation = () => {
    setActiveConversationId(null);
    setMessages([]);
    setUserScrolledUp(false);
  };

  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this conversation?")) return;
    try {
      const res = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
      if (res.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (activeConversationId === id) handleNewConversation();
      }
    } catch (err) {
      console.error("Failed to delete conversation:", err);
    }
  };

  // Submit new message
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = input.trim();
    if (!query || isLoading) return;

    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: query,
      created_at: new Date().toISOString(),
      conversation_id: activeConversationId || "",
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);
    setUserScrolledUp(false);

    const tempAssistantId = (Date.now() + 1).toString();
    const assistantMsg: Message = {
      id: tempAssistantId,
      role: "assistant",
      content: "",
      created_at: new Date().toISOString(),
      conversation_id: activeConversationId || "",
    };
    setMessages((prev) => [...prev, assistantMsg]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          conversationId: activeConversationId,
        }),
      });

      if (!res.ok) throw new Error(await res.text());

      const newConvId = res.headers.get("X-Conversation-Id");
      if (newConvId && !activeConversationId) {
        setActiveConversationId(newConvId);
        fetchConversations();
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let streamedContent = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          streamedContent += chunk;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempAssistantId
                ? { ...m, content: streamedContent }
                : m
            )
          );
        }
      }

      if (!streamedContent.trim()) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempAssistantId
              ? {
                  ...m,
                  content:
                    "The free model provider was momentarily busy. Please try asking again in a few seconds or click the Regenerate button below.",
                }
              : m
          )
        );
      }
    } catch (err) {
      console.error("Chat error:", err);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempAssistantId
            ? { ...m, content: "Sorry, something went wrong. Please check your connection and try again." }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Regenerate Assistant response
  const handleRegenerate = async (assistantMsgId: string) => {
    if (isLoading) return;

    const msgIndex = messages.findIndex((m) => m.id === assistantMsgId);
    if (msgIndex === -1) return;

    // Find preceding user message
    const precedingUserMsg = messages
      .slice(0, msgIndex)
      .reverse()
      .find((m) => m.role === "user");

    if (!precedingUserMsg) return;

    // Truncate messages up to the user message
    const userMsgIndex = messages.findIndex((m) => m.id === precedingUserMsg.id);
    const retainedMessages = messages.slice(0, userMsgIndex + 1);

    const tempAssistantId = (Date.now() + 1).toString();
    const assistantMsg: Message = {
      id: tempAssistantId,
      role: "assistant",
      content: "",
      created_at: new Date().toISOString(),
      conversation_id: activeConversationId || "",
    };

    setMessages([...retainedMessages, assistantMsg]);
    setIsLoading(true);
    setUserScrolledUp(false);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: precedingUserMsg.content,
          conversationId: activeConversationId,
        }),
      });

      if (!res.ok) throw new Error(await res.text());

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let streamedContent = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          streamedContent += chunk;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempAssistantId
                ? { ...m, content: streamedContent }
                : m
            )
          );
        }
      }

      if (!streamedContent.trim()) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempAssistantId
              ? {
                  ...m,
                  content:
                    "The free model provider was momentarily busy. Please try asking again in a few seconds or click the Regenerate button below.",
                }
              : m
          )
        );
      }
    } catch (err) {
      console.error("Regenerate error:", err);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempAssistantId
            ? { ...m, content: "Sorry, failed to regenerate response. Please try again." }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const suggestedPrompts = [
    { title: "Summarize key takeaways", desc: "Get a high-level briefing of your documents" },
    { title: "Explain the main concepts", desc: "Break down core ideas and methodologies" },
    { title: "Find action items & tasks", desc: "Identify deliverables, owners, and timelines" },
    { title: "What questions does this answer?", desc: "Discover what topics are covered in the docs" },
  ];

  return (
    <div className="flex h-[calc(100vh-60px)] w-full overflow-hidden bg-[#0a0a10]">
      {/* ─── Conversation History Sidebar ─── */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col border-r border-white/[0.08] bg-[#0c0c16] overflow-hidden z-10"
          >
            <div className="p-3">
              <button
                onClick={handleNewConversation}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white hover:bg-white/[0.08] hover:border-blue-500/40 shadow-sm transition-all active:scale-[0.98]"
              >
                <Plus className="h-4 w-4 text-blue-400" />
                New Chat
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-2 space-y-1">
              {isLoadingConv ? (
                <div className="space-y-2 p-2">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-10 rounded-xl shimmer bg-white/[0.03]"
                    />
                  ))}
                </div>
              ) : conversations.length === 0 ? (
                <div className="p-6 text-center text-xs text-zinc-500">
                  No conversations yet. Start one now!
                </div>
              ) : (
                conversations.map((conv) => {
                  const isActive = activeConversationId === conv.id;
                  return (
                    <div
                      key={conv.id}
                      onClick={() => loadConversation(conv.id)}
                      className={cn(
                        "group flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-all",
                        isActive
                          ? "bg-blue-600/15 border border-blue-500/30 text-blue-200 font-medium shadow-sm"
                          : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                      )}
                    >
                      <div className="flex items-center gap-2.5 truncate min-w-0">
                        <MessageSquare
                          className={cn(
                            "h-3.5 w-3.5 flex-shrink-0",
                            isActive ? "text-blue-400" : "text-zinc-500"
                          )}
                        />
                        <span className="truncate text-xs sm:text-sm">{conv.title}</span>
                      </div>
                      <button
                        onClick={(e) => handleDeleteConversation(conv.id, e)}
                        className="rounded p-1 text-zinc-500 opacity-0 hover:text-rose-400 hover:bg-rose-500/10 group-hover:opacity-100 transition-all"
                        title="Delete chat"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Main Chat Area ─── */}
      <div className="relative flex flex-1 flex-col overflow-hidden bg-gradient-to-b from-[#0a0a12] via-[#0d0d18] to-[#0a0a12]">
        {/* Top Header Bar */}
        <div className="flex h-12 items-center justify-between border-b border-white/[0.08] bg-[#0c0c16]/80 backdrop-blur-md px-4 z-10">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
              title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeft className="h-4 w-4" />
              )}
            </button>
            <div className="h-4 w-[1px] bg-white/[0.1]" />
            <span className="text-xs sm:text-sm font-medium text-zinc-200 truncate max-w-xs sm:max-w-md">
              {activeConversationId
                ? conversations.find((c) => c.id === activeConversationId)?.title || "Chat"
                : "Personal Knowledge Assistant"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Grounded RAG Active</span>
            </div>
          </div>
        </div>

        {/* ─── Messages Scroll Container ─── */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 md:px-8"
        >
          {messages.length === 0 ? (
            /* Empty State Hero */
            <div className="flex h-full min-h-[460px] flex-col items-center justify-center p-4 text-center max-w-2xl mx-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mb-5"
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 shadow-[0_0_30px_rgba(59,130,246,0.35)] border border-blue-400/30">
                  <Sparkles className="h-8 w-8 text-white" />
                </div>
              </motion.div>

              <h2 className="text-2xl font-bold tracking-tight text-white">
                Personal Knowledge Assistant
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-400 max-w-md">
                Ask questions about your uploaded documents. Responses are synthesized directly from your personal knowledge base with citations and page numbers.
              </p>

              {/* Suggested Questions Grid */}
              <div className="mt-8 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                {suggestedPrompts.map((prompt, i) => (
                  <motion.button
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 + i * 0.05 }}
                    onClick={() => {
                      setInput(prompt.title);
                      if (textareaRef.current) textareaRef.current.focus();
                    }}
                    className="group rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5 text-left hover:border-blue-500/40 hover:bg-white/[0.05] transition-all shadow-sm"
                  >
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-3.5 w-3.5 text-blue-400 group-hover:scale-110 transition-transform" />
                      <p className="text-xs sm:text-sm font-medium text-white group-hover:text-blue-200 transition-colors">
                        {prompt.title}
                      </p>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      {prompt.desc}
                    </p>
                  </motion.button>
                ))}
              </div>
            </div>
          ) : (
            /* Message List */
            <div className="mx-auto max-w-4xl space-y-4">
              {messages.map((msg, index) => {
                // If it's an assistant placeholder waiting for first streamed token:
                if (
                  msg.role === "assistant" &&
                  !msg.content &&
                  isLoading &&
                  index === messages.length - 1
                ) {
                  return <TypingIndicator key={msg.id} />;
                }

                const isActivelyStreaming =
                  isLoading &&
                  index === messages.length - 1 &&
                  msg.role === "assistant";

                return (
                  <ChatMessage
                    key={msg.id}
                    id={msg.id}
                    role={msg.role}
                    content={msg.content}
                    createdAt={msg.created_at}
                    isStreaming={isActivelyStreaming}
                    onRegenerate={
                      msg.role === "assistant" && !isLoading
                        ? () => handleRegenerate(msg.id)
                        : undefined
                    }
                  />
                );
              })}

              <div ref={messagesEndRef} className="h-2" />
            </div>
          )}
        </div>

        {/* Floating Scroll-to-Bottom Button */}
        <AnimatePresence>
          {showScrollBottom && (
            <motion.button
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.9 }}
              onClick={() => scrollToBottom(true)}
              className="absolute bottom-24 right-8 z-20 flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#161628]/90 backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-white shadow-xl shadow-black/50 hover:bg-white/[0.1] hover:border-blue-500/40 transition-all cursor-pointer"
            >
              <ArrowDown className="h-3.5 w-3.5 text-blue-400 animate-bounce" />
              <span>Scroll to newest</span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* ─── Bottom Chat Input Bar ─── */}
        <div className="border-t border-white/[0.08] bg-[#0c0c16]/80 backdrop-blur-md p-4">
          <div className="mx-auto max-w-3xl">
            <form onSubmit={handleSubmit} className="relative w-full">
              <div className="relative flex items-end rounded-2xl border border-white/[0.09] bg-[#121220]/90 shadow-xl shadow-black/40 focus-within:border-blue-500/50 focus-within:shadow-[0_0_25px_rgba(59,130,246,0.2)] transition-all">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (input.trim() && !isLoading) handleSubmit();
                    }
                  }}
                  placeholder="Ask a question about your knowledge documents..."
                  rows={1}
                  disabled={isLoading}
                  className="w-full resize-none bg-transparent px-4 py-3.5 pr-14 text-sm text-white placeholder:text-zinc-500 focus:outline-none disabled:opacity-50"
                  style={{ maxHeight: "160px" }}
                />
                <div className="absolute bottom-2.5 right-2.5">
                  <button
                    type="submit"
                    disabled={!input.trim() || isLoading}
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 text-white shadow-md shadow-blue-500/25 hover:brightness-110 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    title="Send message"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
              <p className="mt-2 px-1 text-center text-[11px] text-zinc-500">
                Press <kbd className="rounded border border-white/[0.1] bg-white/[0.05] px-1 py-0.5 text-[10px] text-zinc-400 font-mono">Enter</kbd> to send · <kbd className="rounded border border-white/[0.1] bg-white/[0.05] px-1 py-0.5 text-[10px] text-zinc-400 font-mono">Shift + Enter</kbd> for new line
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
