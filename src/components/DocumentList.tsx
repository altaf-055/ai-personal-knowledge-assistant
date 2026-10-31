"use client";

import React, { useState } from "react";
import {
  FileText,
  Trash2,
  Calendar,
  HardDrive,
  CheckCircle2,
  Eye,
  X,
  Loader2,
  AlertCircle,
} from "lucide-react";
import type { Document } from "@/types";

interface DocumentListProps {
  documents: Document[];
  onDelete: (id: string) => Promise<void>;
  isLoading?: boolean;
}

export default function DocumentList({
  documents,
  onDelete,
  isLoading,
}: DocumentListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Preview state
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
  const [previewContent, setPreviewContent] = useState<string | null>(null);
  const [previewChunks, setPreviewChunks] = useState<number | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const handleOpenPreview = async (doc: Document) => {
    setPreviewDoc(doc);
    setPreviewContent(null);
    setPreviewChunks(null);
    setLoadingPreview(true);

    try {
      const res = await fetch(`/api/documents/${doc.id}`);
      if (res.ok) {
        const data = await res.json();
        setPreviewContent(data.document.content || "No content found.");
        setPreviewChunks(data.chunksCount ?? null);
      } else {
        setPreviewContent(doc.content || "Content unavailable.");
      }
    } catch {
      setPreviewContent(doc.content || "Error loading document preview.");
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
      if (previewDoc?.id === id) {
        setPreviewDoc(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const formatSize = (bytes: number) => {
    if (!bytes && bytes !== 0) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-14 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800"
          />
        ))}
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-200 py-12 text-center dark:border-zinc-800">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-400 dark:bg-zinc-800 mb-3">
          <FileText className="h-5 w-5" />
        </div>
        <h4 className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
          No documents added yet
        </h4>
        <p className="mt-1 max-w-sm text-xs text-zinc-400">
          Upload documents above to enable semantic search and AI grounding.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="divide-y border rounded-xl overflow-hidden bg-white dark:bg-zinc-900">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="group flex items-center justify-between p-3.5 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
          >
            <div
              onClick={() => handleOpenPreview(doc)}
              className="flex items-center gap-3 min-w-0 cursor-pointer flex-1"
            >
              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h5 className="truncate text-sm font-medium text-zinc-800 dark:text-zinc-200 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                  {doc.name}
                </h5>
                <div className="mt-0.5 flex flex-wrap items-center gap-2.5 text-xs text-zinc-400">
                  <span className="flex items-center gap-1">
                    <HardDrive className="h-3 w-3" />
                    {formatSize(doc.size)}
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {formatDate(doc.created_at)}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" /> Indexed
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 pl-3">
              <button
                onClick={() => handleOpenPreview(doc)}
                className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
                title="Preview"
              >
                <Eye className="h-4 w-4" />
              </button>

              <button
                onClick={() => setConfirmDeleteId(doc.id)}
                disabled={deletingId === doc.id}
                className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-950/50 disabled:opacity-50"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-xl border bg-white p-5 shadow-lg dark:bg-zinc-900">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
                <AlertCircle className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                Delete document?
              </h3>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-5">
              This will permanently delete this document and remove its embeddings from the knowledge base.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setConfirmDeleteId(null)}
                disabled={Boolean(deletingId)}
                className="rounded-lg border px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                onClick={() => handleConfirmDelete(confirmDeleteId)}
                disabled={Boolean(deletingId)}
                className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deletingId ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document Content Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="relative flex max-h-[80vh] w-full max-w-2xl flex-col rounded-xl border bg-white shadow-xl dark:bg-zinc-900 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b px-5 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="h-4 w-4 text-zinc-500" />
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-zinc-900 dark:text-white">
                    {previewDoc.name}
                  </h3>
                  <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                    <span>{formatSize(previewDoc.size)}</span>
                    <span>·</span>
                    <span>{formatDate(previewDoc.created_at)}</span>
                    {previewChunks !== null && (
                      <>
                        <span>·</span>
                        <span className="text-blue-600 dark:text-blue-400 font-medium">
                          {previewChunks} chunks
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                className="rounded-md p-1.5 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-5">
              {loadingPreview ? (
                <div className="flex h-40 flex-col items-center justify-center gap-2 text-zinc-400">
                  <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                  <span className="text-xs">Loading document content...</span>
                </div>
              ) : (
                <pre className="font-mono text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words bg-zinc-50 dark:bg-zinc-950 p-4 rounded-lg border">
                  {previewContent}
                </pre>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end border-t px-5 py-2.5 bg-zinc-50 dark:bg-zinc-900/50">
              <button
                onClick={() => setPreviewDoc(null)}
                className="rounded-lg border px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
