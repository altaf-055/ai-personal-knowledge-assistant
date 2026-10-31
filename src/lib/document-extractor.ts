/**
 * document-extractor.ts
 *
 * Modular text-extraction layer for the AI Knowledge Assistant.
 * Handles PDF, DOCX, and all existing plain-text formats.
 *
 * Design goals:
 *  - Each format is isolated in its own handler function.
 *  - Page-number metadata is preserved for PDFs.
 *  - DOCX tables are extracted alongside paragraphs.
 *  - Extraction errors are caught and surfaced without crashing the server.
 *  - The module is intentionally server-only (Node.js Buffer APIs).
 */

export interface ExtractedPage {
  /** 1-based page number (present for PDF; undefined for other formats) */
  pageNumber?: number;
  text: string;
}

export interface ExtractionResult {
  /** All extracted pages / sections */
  pages: ExtractedPage[];
  /** Flat combined text (convenience accessor) */
  fullText: string;
  /** Detected file type label */
  fileType: "pdf" | "docx" | "text";
}

// ---------------------------------------------------------------------------
// PDF extraction
// ---------------------------------------------------------------------------

/**
 * Extract text from a PDF buffer, preserving per-page metadata.
 *
 * Uses pdf-parse under the hood.  If a PDF has no extractable text
 * (e.g. a scanned document) the page text will be empty and the caller
 * can decide to reject or flag the document so OCR can be added later.
 */
export async function extractPdf(buffer: Buffer): Promise<ExtractionResult> {
  const pdfModule = await import("pdf-parse");

  // Handle pdf-parse v2 (class PDFParse)
  if (pdfModule.PDFParse) {
    const parser = new pdfModule.PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      const pages: ExtractedPage[] = (result.pages || [])
        .map((p: { text: string; num: number }) => ({
          pageNumber: p.num,
          text: (p.text || "").trim(),
        }))
        .filter((p) => p.text.length > 0);

      let fullText = (result.text || "").trim();
      if (!fullText && pages.length > 0) {
        fullText = pages.map((p) => p.text).join("\n\n");
      }

      // If pages array is empty but full text exists, ensure fullText is not dropped
      if (pages.length === 0 && fullText) {
        pages.push({ pageNumber: 1, text: fullText });
      }

      return { pages, fullText, fileType: "pdf" };
    } finally {
      if (typeof parser.destroy === "function") {
        await parser.destroy();
      }
    }
  }

  // Fallback for pdf-parse v1 (function export)
  const pdfParse = (pdfModule as Record<string, unknown>).default ?? pdfModule;
  if (typeof pdfParse === "function") {
    const data = await pdfParse(buffer);
    const text = data.text?.trim() ?? "";
    const pages: ExtractedPage[] = [];

    // Split text by form-feed characters (\f) if present to recover actual page boundaries
    const pageTexts = text.split(/\f+/).map((pt: string) => pt.trim()).filter(Boolean);
    if (pageTexts.length > 0) {
      for (let i = 0; i < pageTexts.length; i++) {
        pages.push({ pageNumber: i + 1, text: pageTexts[i] });
      }
    } else if (text) {
      pages.push({ pageNumber: 1, text });
    }

    return { pages, fullText: text, fileType: "pdf" };
  }

  throw new Error("Failed to initialize PDF parser: unsupported library export");
}


// ---------------------------------------------------------------------------
// DOCX extraction
// ---------------------------------------------------------------------------

/**
 * Extract text from a DOCX buffer using mammoth.
 * Paragraphs and table cells are both captured.
 *
 * DOCX files do not have a native "page" concept in their XML, so
 * pageNumber is not set for DOCX chunks.
 */
export async function extractDocx(buffer: Buffer): Promise<ExtractionResult> {
  const mammoth = await import("mammoth");

  // extractRawText strips all formatting and gives clean plain text.
  // We use it instead of convertToHtml to avoid HTML-parsing overhead.
  const result = await mammoth.extractRawText({ buffer });

  if (result.messages.length > 0) {
    // Log non-fatal warnings (e.g. unsupported features) but do not throw.
    const warnings = result.messages.filter((m) => m.type === "warning");
    if (warnings.length > 0) {
      console.warn("[document-extractor] DOCX extraction warnings:", warnings);
    }
  }

  const text = result.value?.trim() ?? "";
  const pages: ExtractedPage[] = [{ text }];

  return { pages, fullText: text, fileType: "docx" };
}

// ---------------------------------------------------------------------------
// Plain-text extraction (existing formats: txt, md, csv, json, code files)
// ---------------------------------------------------------------------------

/**
 * "Extract" text from a plain-text buffer.
 * Simply decodes the buffer as UTF-8; no structural processing needed.
 */
export function extractText(buffer: Buffer): ExtractionResult {
  const text = buffer.toString("utf-8").trim();
  return {
    pages: [{ text }],
    fullText: text,
    fileType: "text",
  };
}

// ---------------------------------------------------------------------------
// Dispatcher
// ---------------------------------------------------------------------------

/** Supported MIME types for binary document formats */
const PDF_MIMES = new Set([
  "application/pdf",
  "application/x-pdf",
]);

const DOCX_MIMES = new Set([
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/docx",
  "application/msword", // .doc — we handle gracefully even though it's older format
]);

/**
 * Detect format from file extension (fallback when MIME is unreliable,
 * e.g. Windows sending application/octet-stream).
 */
function detectFormatFromExtension(filename: string): "pdf" | "docx" | "text" {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".docx")) return "docx";
  return "text";
}

/**
 * Main dispatcher: choose the correct extractor based on MIME type and filename.
 *
 * @param buffer   Raw file bytes
 * @param filename Original filename (used for extension-based fallback)
 * @param mimeType MIME type reported by the browser (may be unreliable)
 */
export async function extractDocument(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<ExtractionResult> {
  // Normalize MIME
  const mime = (mimeType || "").toLowerCase().trim();

  let result: ExtractionResult;
  if (PDF_MIMES.has(mime) || detectFormatFromExtension(filename) === "pdf") {
    result = await extractPdf(buffer);
  } else if (DOCX_MIMES.has(mime) || detectFormatFromExtension(filename) === "docx") {
    result = await extractDocx(buffer);
  } else {
    // All other formats (txt, md, csv, json, code files) are plain text
    result = extractText(buffer);
  }

  // Diagnostic logging
  console.log(
    `[Diagnostics:Extraction] File: "${filename}" | Type: ${result.fileType} | Length: ${result.fullText.length} chars | Words: ${result.fullText.split(/\s+/).filter(Boolean).length} | Pages/Sections: ${result.pages.length}`
  );

  return result;
}
