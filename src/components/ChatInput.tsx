"use client";

import React, { useRef, useEffect } from "react";
import { ArrowUp, Loader2 } from "lucide-react";

interface ChatInputProps {
  input: string;
  setInput: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  disabled?: boolean;
  placeholder?: string;
}

export default function ChatInput({
  input,
  setInput,
  onSubmit,
  isLoading,
  disabled,
  placeholder = "Ask a question about your knowledge documents...",
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        160
      )}px`;
    }
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !isLoading && !disabled) {
        onSubmit(e);
      }
    }
  };

  return (
    <form onSubmit={onSubmit} className="relative w-full">
      <div className="relative flex items-end rounded-2xl border border-white/[0.09] bg-[#121220]/90 shadow-xl shadow-black/40 focus-within:border-blue-500/50 focus-within:shadow-[0_0_25px_rgba(59,130,246,0.2)] transition-all">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={1}
          disabled={disabled || isLoading}
          className="w-full resize-none bg-transparent px-4 py-3.5 pr-14 text-sm text-white placeholder:text-zinc-500 focus:outline-none disabled:opacity-50"
          style={{ maxHeight: "160px" }}
        />
        <div className="absolute bottom-2.5 right-2.5">
          <button
            type="submit"
            disabled={!input.trim() || isLoading || disabled}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 text-white shadow-md shadow-blue-500/25 hover:brightness-110 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            title="Send"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
      <p className="mt-2 px-1 text-center text-[11px] text-zinc-500">
        Press <kbd className="rounded border border-white/[0.1] bg-white/[0.05] px-1 py-0.5 text-[10px] text-zinc-400 font-mono">Enter</kbd> to send · <kbd className="rounded border border-white/[0.1] bg-white/[0.05] px-1 py-0.5 text-[10px] text-zinc-400 font-mono">Shift + Enter</kbd> for new line
      </p>
    </form>
  );
}
