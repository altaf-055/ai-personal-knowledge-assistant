import { createClient } from "@/lib/supabase/server";
import { generateEmbeddings, chunkText } from "@/lib/embeddings";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 120; // 2 minutes execution window for processing 25 MiB documents

/**
 * GET /api/documents
 * Lists all uploaded documents belonging to the authenticated user.
 */
export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: documents, error } = await supabase
      .from("documents")
      .select("id, name, type, size, created_at, updated_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching documents:", error);
      return NextResponse.json(
        { error: "Failed to fetch documents" },
        { status: 500 }
      );
    }

    return NextResponse.json({ documents: documents || [] });
  } catch (error) {
    console.error("Documents GET error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/documents
 * Uploads a document (PDF, DOCX, text, markdown, csv, json, code files),
 * extracts text content, splits it into chunks, generates vector embeddings
 * in batch, and stores them in Supabase.
 *
 * PDF chunks include per-page metadata for citation accuracy.
 * DOCX paragraphs and tables are extracted via mammoth.
 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    // Limit file size to 25 MiB (26,214,400 bytes)
    const MAX_FILE_SIZE = 25 * 1024 * 1024;
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size exceeds the 25 MiB limit." },
        { status: 400 }
      );
    }

    // -------------------------------------------------------------------------
    // Server-side file-type validation
    // -------------------------------------------------------------------------
    const allowedExtensions =
      /\.(pdf|docx|txt|md|markdown|csv|tsv|json|jsonl|js|jsx|ts|tsx|py|html|htm|css|scss|sql|yaml|yml|xml|log|sh|bash|zsh|ps1|bat|java|cpp|c|h|cs|rs|go|php|rb|swift|kt|toml|ini|env)$/i;

    const allowedMimes = new Set([
      "application/pdf",
      "application/x-pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/docx",
      "application/msword",
      "text/plain",
      "text/markdown",
      "text/csv",
      "text/tab-separated-values",
      "application/json",
      "application/javascript",
      "application/x-javascript",
      "application/typescript",
      "application/xml",
      "application/sql",
      // Windows often sends this for arbitrary files — fall back to extension
      "application/octet-stream",
      "",
    ]);

    const mimeOk = !file.type || allowedMimes.has(file.type.toLowerCase());
    const extOk = allowedExtensions.test(file.name);

    if (!extOk && !mimeOk) {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Supported formats: .pdf, .docx, .txt, .md, .csv, .json, and common code files.",
        },
        { status: 400 }
      );
    }

    // -------------------------------------------------------------------------
    // Text extraction — dispatched to the correct extractor
    // -------------------------------------------------------------------------
    const { extractDocument } = await import("@/lib/document-extractor");

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let extractionResult;
    try {
      extractionResult = await extractDocument(buffer, file.name, file.type || "");
    } catch (extractionError) {
      console.error("[documents/route] Extraction error:", extractionError);
      const msg =
        extractionError instanceof Error
          ? extractionError.message
          : "Failed to extract text from the document.";
      return NextResponse.json({ error: msg }, { status: 422 });
    }

    const { pages, fullText } = extractionResult;

    if (!fullText.trim()) {
      return NextResponse.json(
        {
          error:
            "No readable text could be extracted from this file. " +
            "PDFs with only scanned images require OCR (not yet supported).",
        },
        { status: 400 }
      );
    }

    // -------------------------------------------------------------------------
    // Build chunks — PDFs preserve per-page metadata; everything else uses fullText.
    // Includes resilient fallback to fullText so NO text from beginning, middle,
    // or end is ever dropped.
    // -------------------------------------------------------------------------
    interface ChunkMeta {
      text: string;
      pageNumber: number | null;
    }

    const chunkMetas: ChunkMeta[] = [];

    if (extractionResult.fileType === "pdf" && pages.length > 0) {
      for (const page of pages) {
        if (!page.text?.trim()) continue;
        const pageChunks = chunkText(page.text);
        for (const chunk of pageChunks) {
          if (chunk.trim()) {
            chunkMetas.push({ text: chunk, pageNumber: page.pageNumber ?? null });
          }
        }
      }
    }

    // Resilient fallback: If no chunks resulted from page iteration (e.g. non-PDF
    // or PDF with unpartitioned page text), chunk fullText directly.
    if (chunkMetas.length === 0 && fullText.trim()) {
      const textChunks = chunkText(fullText);
      for (const chunk of textChunks) {
        if (chunk.trim()) {
          chunkMetas.push({ text: chunk, pageNumber: null });
        }
      }
    }

    if (chunkMetas.length === 0) {
      return NextResponse.json(
        { error: "Document contains no readable text." },
        { status: 400 }
      );
    }

    const chunkTexts = chunkMetas.map((m) => m.text);

    // -------------------------------------------------------------------------
    // Generate embeddings for ALL chunks FIRST before committing to database.
    // If embedding generation fails, no incomplete or orphaned document is left.
    // -------------------------------------------------------------------------
    let embeddings: number[][];
    try {
      embeddings = await generateEmbeddings(chunkTexts);
    } catch (embeddingError) {
      console.error("[documents/route] Embedding generation error:", embeddingError);
      const errMsg =
        embeddingError instanceof Error
          ? embeddingError.message
          : "Failed to generate vector embeddings for document.";
      return NextResponse.json({ error: errMsg }, { status: 502 });
    }

    if (embeddings.length !== chunkMetas.length) {
      return NextResponse.json(
        {
          error: `Embedding count mismatch: generated ${embeddings.length} embeddings for ${chunkMetas.length} chunks.`,
        },
        { status: 502 }
      );
    }

    // -------------------------------------------------------------------------
    // Persist document record with full text (not truncated to 10k chars)
    // -------------------------------------------------------------------------
    const canonicalType =
      extractionResult.fileType === "pdf"
        ? "application/pdf"
        : extractionResult.fileType === "docx"
        ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        : file.type || "text/plain";

    // Store up to 200,000 characters for rich preview without truncating typical documents
    const previewContent =
      fullText.length > 200_000 ? fullText.substring(0, 200_000) : fullText;

    const { data: document, error: docError } = await supabase
      .from("documents")
      .insert({
        user_id: user.id,
        name: file.name,
        type: canonicalType,
        size: file.size,
        content: previewContent,
      })
      .select()
      .single();

    if (docError || !document) {
      console.error("Error creating document:", docError);
      return NextResponse.json(
        { error: "Failed to save document to database" },
        { status: 500 }
      );
    }

    // -------------------------------------------------------------------------
    // Prepare chunk rows for Supabase
    // -------------------------------------------------------------------------
    const chunkRows = chunkMetas.map((meta, index) => ({
      document_id: document.id,
      user_id: user.id,
      content: meta.text,
      embedding: embeddings[index],
      chunk_index: index,
      page_number: meta.pageNumber,
      source_filename: file.name,
    }));

    // -------------------------------------------------------------------------
    // Insert chunks into Supabase in controlled batches
    // -------------------------------------------------------------------------
    const DB_BATCH_SIZE = 50;
    const dbBatches: (typeof chunkRows)[] = [];
    for (let i = 0; i < chunkRows.length; i += DB_BATCH_SIZE) {
      dbBatches.push(chunkRows.slice(i, i + DB_BATCH_SIZE));
    }

    try {
      for (const batch of dbBatches) {
        const { error: chunkError } = await supabase
          .from("document_chunks")
          .insert(batch);

        if (chunkError) {
          throw new Error(`Database chunk insert error: ${chunkError.message}`);
        }
      }

      // Verify that ALL chunks have been stored in the database
      const { count: storedCount, error: countError } = await supabase
        .from("document_chunks")
        .select("*", { count: "exact", head: true })
        .eq("document_id", document.id);

      if (countError || storedCount !== chunkRows.length) {
        throw new Error(
          `Chunk verification mismatch: expected ${chunkRows.length} chunks, found ${storedCount ?? 0} in database.`
        );
      }

      const diagnostics = {
        extractedTextLength: fullText.length,
        extractedWordCount: fullText.split(/\s+/).filter(Boolean).length,
        chunksCreated: chunkMetas.length,
        embeddingsGenerated: embeddings.length,
        chunksStored: storedCount,
      };

      console.log(
        `[Diagnostics:UploadSuccess] Document: "${file.name}" | Extracted: ${diagnostics.extractedTextLength} chars | Chunks: ${diagnostics.chunksCreated} | Embeddings: ${diagnostics.embeddingsGenerated} | Stored: ${diagnostics.chunksStored}`
      );

      return NextResponse.json({
        document: {
          id: document.id,
          name: document.name,
          type: document.type,
          size: document.size,
          created_at: document.created_at,
          updated_at: document.updated_at,
        },
        chunksCreated: chunkRows.length,
        diagnostics,
      });
    } catch (dbError) {
      console.error("[documents/route] Chunk persistence error, rolling back:", dbError);
      // Clean rollback: delete document and cascading chunks
      await supabase.from("documents").delete().eq("id", document.id);
      const errMsg =
        dbError instanceof Error
          ? dbError.message
          : "Failed to persist all document chunks to vector database";
      return NextResponse.json({ error: errMsg }, { status: 500 });
    }
  } catch (error) {
    console.error("Documents POST error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to process and index document";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * DELETE /api/documents?id=<documentId>
 * Deletes a document and cascades deletion to its associated chunks and embeddings.
 */
export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const documentId = searchParams.get("id");

    if (!documentId) {
      return NextResponse.json(
        { error: "Document ID is required" },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("documents")
      .delete()
      .eq("id", documentId)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error deleting document:", error);
      return NextResponse.json(
        { error: "Failed to delete document" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Documents DELETE error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
