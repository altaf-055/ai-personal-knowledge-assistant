"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useDropzone } from "react-dropzone";
import {
  Upload,
  FileText,
  Trash2,
  Eye,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  LayoutGrid,
  List,
  Search,
  Filter,
  Calendar,
  HardDrive,
  RefreshCw,
  UploadCloud,
  File,
} from "lucide-react";
import { cn, formatBytes, formatRelativeTime, getFileIcon } from "@/lib/utils";
import type { Document } from "@/types";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};
const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0 },
};

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
  const [previewContent, setPreviewContent] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchDocuments = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/documents");
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch (err) {
      console.error("Failed to load documents:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleUpload = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;

      setUploading(true);
      setUploadStatus("Uploading and processing...");
      setUploadError(null);

      const formData = new FormData();
      formData.append("file", file);

      try {
        const res = await fetch("/api/documents", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Upload failed");
        }

        const data = await res.json();
        setUploadStatus(
          `✓ "${file.name}" indexed — ${data.chunksCreated} chunks created`
        );
        fetchDocuments();
        setTimeout(() => setUploadStatus(null), 5000);
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : "Upload failed"
        );
        setUploadStatus(null);
      } finally {
        setUploading(false);
      }
    },
    []
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleUpload,
    maxFiles: 1,
    disabled: uploading,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        [".docx"],
      "text/*": [".txt", ".md", ".csv", ".json", ".js", ".ts", ".py", ".html"],
    },
  });

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this document?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/documents?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setDocuments((prev) => prev.filter((d) => d.id !== id));
      }
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setDeletingId(null);
    }
  };

  const handlePreview = async (doc: Document) => {
    setPreviewDoc(doc);
    setPreviewContent(null);
    setLoadingPreview(true);
    try {
      const res = await fetch(`/api/documents/${doc.id}`);
      if (res.ok) {
        const data = await res.json();
        setPreviewContent(data.document?.content || "No content available.");
      } else {
        setPreviewContent("Failed to load preview.");
      }
    } catch {
      setPreviewContent("Failed to load preview.");
    } finally {
      setLoadingPreview(false);
    }
  };

  // Filtering
  const filteredDocs = documents.filter((doc) => {
    const matchesSearch = doc.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesType =
      filterType === "all" ||
      (filterType === "pdf" && doc.type?.includes("pdf")) ||
      (filterType === "docx" &&
        (doc.type?.includes("word") || doc.type?.includes("docx"))) ||
      (filterType === "text" &&
        !doc.type?.includes("pdf") &&
        !doc.type?.includes("word") &&
        !doc.type?.includes("docx"));
    return matchesSearch && matchesType;
  });

  const fileTypes = [
    { value: "all", label: "All Files" },
    { value: "pdf", label: "PDF" },
    { value: "docx", label: "DOCX" },
    { value: "text", label: "Text / Code" },
  ];

  return (
    <div className="min-h-full p-6 lg:p-8">
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="mx-auto max-w-5xl space-y-6"
      >
        {/* ─── Header ─── */}
        <motion.div
          variants={item}
          className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h1 className="text-xl font-bold text-white">Document Library</h1>
            <p className="mt-0.5 text-sm text-[var(--foreground-secondary)]">
              Upload, manage, and search your knowledge documents.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-400">
              {documents.length} {documents.length === 1 ? "file" : "files"}
            </span>
            <button
              onClick={fetchDocuments}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground-secondary)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-hover)] transition-colors"
            >
              <RefreshCw className="h-3 w-3" />
              Refresh
            </button>
          </div>
        </motion.div>

        {/* ─── Upload Zone ─── */}
        <motion.div variants={item}>
          <div
            {...getRootProps()}
            className={cn(
              "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 transition-all cursor-pointer",
              isDragActive
                ? "border-blue-500 bg-blue-500/5"
                : "border-[var(--border)] hover:border-[var(--border-hover)] bg-[var(--surface)]/50 hover:bg-[var(--surface)]",
              uploading && "pointer-events-none opacity-70"
            )}
          >
            <input {...getInputProps()} />
            <div
              className={cn(
                "flex h-14 w-14 items-center justify-center rounded-2xl mb-4 transition-colors",
                isDragActive
                  ? "bg-blue-500/10"
                  : "bg-[var(--surface-hover)]"
              )}
            >
              {uploading ? (
                <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
              ) : (
                <UploadCloud
                  className={cn(
                    "h-6 w-6",
                    isDragActive
                      ? "text-blue-400"
                      : "text-[var(--foreground-muted)]"
                  )}
                />
              )}
            </div>
            <h3 className="text-sm font-semibold text-white">
              {isDragActive
                ? "Drop your file here..."
                : uploading
                ? "Processing document..."
                : "Click to upload or drag and drop"}
            </h3>
            <p className="mt-1.5 text-xs text-[var(--foreground-muted)] text-center">
              Supports{" "}
              <span className="text-blue-400">.pdf</span>,{" "}
              <span className="text-blue-400">.docx</span>,{" "}
              .txt, .md, .csv, .json, and code files (up to 25 MiB)
            </p>

            {uploadStatus && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 text-xs text-emerald-400"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {uploadStatus}
              </motion.div>
            )}

            {uploadError && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 flex items-center gap-2 rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-2 text-xs text-red-400"
              >
                <AlertCircle className="h-3.5 w-3.5" />
                {uploadError}
              </motion.div>
            )}
          </div>
        </motion.div>

        {/* ─── Search & Filters ─── */}
        <motion.div
          variants={item}
          className="flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--foreground-muted)]" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documents..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-2 pl-10 pr-4 text-sm text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/10 transition-all"
            />
          </div>
          <div className="flex items-center gap-2">
            {fileTypes.map((ft) => (
              <button
                key={ft.value}
                onClick={() => setFilterType(ft.value)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                  filterType === ft.value
                    ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                    : "text-[var(--foreground-muted)] border border-transparent hover:bg-[var(--surface-hover)]"
                )}
              >
                {ft.label}
              </button>
            ))}
            <div className="ml-1 flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface)]">
              <button
                onClick={() => setViewMode("grid")}
                className={cn(
                  "rounded-l-lg p-1.5 transition-colors",
                  viewMode === "grid"
                    ? "bg-blue-500/10 text-blue-400"
                    : "text-[var(--foreground-muted)] hover:text-[var(--foreground-secondary)]"
                )}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={cn(
                  "rounded-r-lg p-1.5 transition-colors",
                  viewMode === "list"
                    ? "bg-blue-500/10 text-blue-400"
                    : "text-[var(--foreground-muted)] hover:text-[var(--foreground-secondary)]"
                )}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* ─── Document Grid / List ─── */}
        <motion.div variants={item}>
          {isLoading ? (
            <div
              className={cn(
                "gap-4",
                viewMode === "grid"
                  ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                  : "space-y-2"
              )}
            >
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shimmer"
                  style={{ height: viewMode === "grid" ? 160 : 64 }}
                />
              ))}
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-[var(--border)] py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--surface-hover)]">
                <File className="h-6 w-6 text-[var(--foreground-muted)]" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-[var(--foreground-secondary)]">
                  {searchQuery ? "No matching documents" : "No documents yet"}
                </h3>
                <p className="mt-1 text-xs text-[var(--foreground-muted)]">
                  {searchQuery
                    ? "Try a different search term"
                    : "Upload your first document to get started"}
                </p>
              </div>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDocs.map((doc) => (
                <motion.div
                  key={doc.id}
                  layout
                  className="glass-card glass-card-hover group overflow-hidden transition-all"
                >
                  {/* Preview Header */}
                  <div className="flex items-center gap-3 border-b border-[var(--border)] p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-lg">
                      {getFileIcon(doc.type)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">
                        {doc.name}
                      </p>
                      <p className="text-xs text-[var(--foreground-muted)]">
                        {formatBytes(doc.size)}
                      </p>
                    </div>
                  </div>
                  {/* Meta */}
                  <div className="flex items-center justify-between p-3.5">
                    <div className="flex items-center gap-3 text-[11px] text-[var(--foreground-muted)]">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatRelativeTime(doc.created_at)}
                      </span>
                      <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-400">
                        Indexed
                      </span>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handlePreview(doc)}
                        className="rounded-md p-1.5 text-[var(--foreground-muted)] hover:text-blue-400 hover:bg-blue-500/10"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(doc.id)}
                        disabled={deletingId === doc.id}
                        className="rounded-md p-1.5 text-[var(--foreground-muted)] hover:text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                      >
                        {deletingId === doc.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="glass-card overflow-hidden divide-y divide-[var(--border)]">
              {filteredDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="group flex items-center justify-between p-3.5 hover:bg-[var(--surface-hover)] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10 text-sm">
                      {getFileIcon(doc.type)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {doc.name}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-[var(--foreground-muted)]">
                        <span>{formatBytes(doc.size)}</span>
                        <span>·</span>
                        <span>{formatRelativeTime(doc.created_at)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-400">
                      Indexed
                    </span>
                    <button
                      onClick={() => handlePreview(doc)}
                      className="rounded-md p-1.5 text-[var(--foreground-muted)] hover:text-blue-400 hover:bg-blue-500/10 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(doc.id)}
                      disabled={deletingId === doc.id}
                      className="rounded-md p-1.5 text-[var(--foreground-muted)] hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50"
                    >
                      {deletingId === doc.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </motion.div>

      {/* ─── Preview Modal ─── */}
      <AnimatePresence>
        {previewDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => setPreviewDoc(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[80vh] w-full max-w-2xl flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-elevated overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-blue-400" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {previewDoc.name}
                    </h3>
                    <p className="text-xs text-[var(--foreground-muted)]">
                      {formatBytes(previewDoc.size)} ·{" "}
                      {formatRelativeTime(previewDoc.created_at)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="rounded-md p-1.5 text-[var(--foreground-muted)] hover:text-white hover:bg-[var(--surface-hover)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5">
                {loadingPreview ? (
                  <div className="flex h-40 items-center justify-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
                  </div>
                ) : (
                  <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[var(--foreground-secondary)] bg-black/20 p-4 rounded-xl border border-[var(--border)]">
                    {previewContent}
                  </pre>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
