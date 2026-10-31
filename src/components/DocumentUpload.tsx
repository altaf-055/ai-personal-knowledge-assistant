"use client";

import React, { useState, useCallback, useRef } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { UploadCloud, AlertCircle, Loader2, CheckCircle2, X } from "lucide-react";

interface DocumentUploadProps {
  onSuccess?: () => void;
}

export default function DocumentUpload({ onSuccess }: DocumentUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const onDrop = useCallback(
    async (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      setError(null);
      setStatus(null);

      if (fileRejections.length > 0) {
        const rejection = fileRejections[0];
        const errorMsg = rejection.errors
          .map((e) => {
            if (e.code === "file-invalid-type") {
              return `"${rejection.file.name}" is not supported. Supported formats: .pdf, .docx, .txt, .md, .csv, .json, and code files.`;
            }
            if (e.code === "too-many-files") {
              return "Please upload one file at a time.";
            }
            if (e.code === "file-too-large") {
              return `"${rejection.file.name}" is too large. Max file size is 25 MiB.`;
            }
            return e.message;
          })
          .join("; ");
        setError(errorMsg);
        return;
      }

      if (acceptedFiles.length === 0) return;

      const file = acceptedFiles[0];
      setUploading(true);
      setStatus(`Uploading ${file.name}...`);

      const controller = new AbortController();
      abortControllerRef.current = controller;
      // 3-minute timeout safety for large files (up to 25 MiB)
      const timeoutId = setTimeout(() => {
        controller.abort();
      }, 180000);

      try {
        const formData = new FormData();
        formData.append("file", file);

        setStatus("Processing, extracting text & generating embeddings...");
        const response = await fetch("/api/documents", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        const rawText = await response.text().catch(() => "");
        let data: { error?: string; chunksCreated?: number } = {};
        try {
          data = JSON.parse(rawText);
        } catch {
          if (!response.ok) {
            throw new Error(
              response.status === 413
                ? "File exceeds the server payload limit (HTTP 413)."
                : `Server error (${response.status}: ${response.statusText || "Request failed"})`
            );
          }
        }

        if (!response.ok) {
          throw new Error(data.error || `Upload failed (Status ${response.status})`);
        }

        setStatus(`Indexed successfully (${data.chunksCreated ?? 0} chunks).`);
        setTimeout(() => {
          setStatus(null);
          setUploading(false);
          if (onSuccess) onSuccess();
        }, 1500);
      } catch (err: unknown) {
        clearTimeout(timeoutId);
        if (err instanceof Error && err.name === "AbortError") {
          setError("Upload timed out after 3 minutes. Please try again or check your connection.");
        } else {
          setError(err instanceof Error ? err.message : "Upload failed");
        }
        setUploading(false);
        setStatus(null);
      } finally {
        abortControllerRef.current = null;
      }
    },
    [onSuccess]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles: 1,
    maxSize: 25 * 1024 * 1024, // 25 MiB (26,214,400 bytes)
    disabled: uploading,
    accept: {
      // ── Binary document formats ──────────────────────────────────────────
      "application/pdf": [".pdf", ".PDF"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
        ".docx", ".DOCX",
      ],
      // ── Text / data / code formats (unchanged) ───────────────────────────
      "text/*": [],
      "application/json": [".json", ".JSON", ".jsonl"],
      "application/javascript": [".js", ".jsx", ".mjs"],
      "application/typescript": [".ts", ".tsx"],
      "application/xml": [".xml"],
      "application/sql": [".sql"],
      "text/plain": [
        ".txt", ".TXT",
        ".md", ".MD", ".markdown",
        ".csv", ".CSV", ".tsv",
        ".py", ".PY",
        ".js", ".jsx", ".ts", ".tsx",
        ".html", ".htm", ".css", ".scss",
        ".sql", ".SQL",
        ".yaml", ".yml",
        ".xml", ".log",
        ".sh", ".bash", ".ps1", ".bat",
        ".java", ".cpp", ".c", ".h", ".cs", ".rs", ".go",
        ".toml", ".ini", ".env"
      ],
    },
  });

  return (
    <div className="w-full">
      <div
        {...getRootProps()}
        className={`relative flex flex-col items-center justify-center rounded-xl border border-dashed p-8 transition-all cursor-pointer ${
          isDragActive
            ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/20"
            : "border-zinc-300 hover:border-zinc-400 bg-zinc-50/50 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/30 dark:hover:border-zinc-700"
        } ${uploading ? "pointer-events-none opacity-80" : ""}`}
      >
        <input {...getInputProps()} />

        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 mb-3">
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          ) : (
            <UploadCloud className="h-5 w-5" />
          )}
        </div>

        <h4 className="text-sm font-medium text-zinc-900 dark:text-white">
          {isDragActive
            ? "Drop your file here..."
            : uploading
            ? "Processing knowledge file..."
            : "Click to upload or drag and drop"}
        </h4>
        <p className="mt-1 text-xs text-zinc-400 text-center">
          Supports <span className="font-medium text-zinc-600 dark:text-zinc-300">.pdf</span>,{" "}
          <span className="font-medium text-zinc-600 dark:text-zinc-300">.docx</span>,{" "}
          .txt, .md, .csv, .json, and code files (up to 25 MiB)
        </p>

        {status && (
          <div className="mt-3 flex items-center gap-2 rounded-md bg-blue-50 px-2.5 py-1 text-xs text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            {uploading ? (
              <Loader2 className="h-3 w-3 animate-spin shrink-0" />
            ) : (
              <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
            )}
            <span>{status}</span>
          </div>
        )}

        {error && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-md bg-red-50 px-2.5 py-1.5 text-xs text-red-600 dark:bg-red-950/60 dark:text-red-300 max-w-full">
            <div className="flex items-center gap-2 overflow-hidden">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{error}</span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setError(null);
              }}
              className="ml-2 rounded p-0.5 hover:bg-red-100 dark:hover:bg-red-900/50 shrink-0"
              title="Dismiss error"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
