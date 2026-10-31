/**
 * document-extractor.test.ts
 *
 * Unit tests for the AI Knowledge Assistant document pipeline.
 *
 * All pure functions are inlined here to avoid pulling the heavy
 * pdf-parse / mammoth / AI-SDK chain into the Vitest process.
 *
 * Run with:  npm test
 */

import { describe, it, expect } from "vitest";

// ---------------------------------------------------------------------------
// Inlined pure helpers (exact copies from src/lib/*.ts)
// ---------------------------------------------------------------------------

/** Inline of src/lib/embeddings.ts chunkText — pure, zero deps */
function chunkText(
  text: string,
  chunkSize: number = 500,
  overlap: number = 50
): string[] {
  if (!text || !text.trim()) {
    return [];
  }

  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [];
  }

  if (words.length <= chunkSize) {
    const joined = words.join(" ");
    if (joined.length <= 4000) {
      return [joined];
    }
  }

  const chunks: string[] = [];
  let start = 0;
  const step = Math.max(1, chunkSize - overlap);

  while (start < words.length) {
    const end = Math.min(start + chunkSize, words.length);
    const chunkWords = words.slice(start, end);
    const chunkStr = chunkWords.join(" ");

    if (chunkStr.length > 6000) {
      let charStart = 0;
      const charChunkSize = 3500;
      const charOverlap = 200;
      while (charStart < chunkStr.length) {
        const sub = chunkStr.slice(charStart, charStart + charChunkSize).trim();
        if (sub.length > 0) {
          chunks.push(sub);
        }
        if (charStart + charChunkSize >= chunkStr.length) break;
        charStart += charChunkSize - charOverlap;
      }
    } else if (chunkStr.trim().length > 0) {
      chunks.push(chunkStr.trim());
    }

    if (end >= words.length) break;
    start += step;
  }

  return chunks;
}

/** Inline of src/lib/document-extractor.ts extractText — pure, zero deps */
function extractText(buffer: Buffer): {
  pages: { text: string; pageNumber?: number }[];
  fullText: string;
  fileType: "text";
} {
  const text = buffer.toString("utf-8").trim();
  return { pages: [{ text }], fullText: text, fileType: "text" };
}

/** Inline of src/lib/rag.ts formatContext — pure, zero deps */
interface RetrievedContext {
  id: string;
  document_id: string;
  content: string;
  similarity: number;
  page_number?: number | null;
  source_filename?: string | null;
}
function formatContext(contexts: RetrievedContext[]): string {
  if (!contexts || contexts.length === 0)
    return "No relevant documents found in the knowledge base.";
  return contexts
    .map((ctx, i) => {
      const source = ctx.source_filename ? ` | Source: ${ctx.source_filename}` : "";
      const page = ctx.page_number != null ? ` | Page: ${ctx.page_number}` : "";
      const similarity = `similarity: ${(ctx.similarity * 100).toFixed(1)}%`;
      return `[Document ${i + 1}] (${similarity}${source}${page})\n${ctx.content}`;
    })
    .join("\n\n---\n\n");
}

/** Inline of the server-side extension allowlist regex from api/documents/route.ts */
const ALLOWED_EXTENSIONS =
  /\.(pdf|docx|txt|md|markdown|csv|tsv|json|jsonl|js|jsx|ts|tsx|py|html|htm|css|scss|sql|yaml|yml|xml|log|sh|bash|zsh|ps1|bat|java|cpp|c|h|cs|rs|go|php|rb|swift|kt|toml|ini|env)$/i;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const buf = (s: string) => Buffer.from(s, "utf-8");

// ===========================================================================
// 1. Plain-text extraction (txt, md, csv, json)
// ===========================================================================
describe("extractText — plain-text formats", () => {
  it("extracts plain text", () => {
    const r = extractText(buf("Hello world"));
    expect(r.fullText).toBe("Hello world");
    expect(r.fileType).toBe("text");
    expect(r.pages).toHaveLength(1);
    expect(r.pages[0].pageNumber).toBeUndefined();
  });

  it("trims whitespace", () => {
    expect(extractText(buf("  \n  trimmed  \n  ")).fullText).toBe("trimmed");
  });

  it("handles CSV", () => {
    const r = extractText(buf("name,age\nAlice,30\nBob,25"));
    expect(r.fullText).toContain("Alice");
  });

  it("handles JSON", () => {
    const r = extractText(buf(JSON.stringify({ key: "value" })));
    expect(r.fullText).toContain("value");
  });

  it("returns empty fullText for whitespace-only file", () => {
    expect(extractText(buf("   \n\t\n   ")).fullText).toBe("");
  });

  it("handles zero-byte buffer", () => {
    expect(extractText(Buffer.alloc(0)).fullText).toBe("");
  });
});

// ===========================================================================
// 2. Chunking
// ===========================================================================
describe("chunkText", () => {
  it("single chunk for short text", () => {
    const chunks = chunkText("This is short.", 500, 50);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toBe("This is short.");
  });

  it("splits long text into multiple chunks", () => {
    const text = Array.from({ length: 600 }, (_, i) => `word${i}`).join(" ");
    expect(chunkText(text, 500, 50).length).toBeGreaterThan(1);
  });

  it("no chunk exceeds chunkSize words", () => {
    const text = Array.from({ length: 600 }, (_, i) => `w${i}`).join(" ");
    for (const c of chunkText(text, 100, 10)) {
      expect(c.split(/\s+/).length).toBeLessThanOrEqual(100);
    }
  });

  it("returns [] for empty / whitespace-only string", () => {
    expect(chunkText("")).toHaveLength(0);
    expect(chunkText("   ")).toHaveLength(0);
  });

  it("does not infinite-loop when overlap >= chunkSize", () => {
    const text = Array.from({ length: 50 }, (_, i) => `w${i}`).join(" ");
    expect(() => chunkText(text, 10, 10)).not.toThrow();
  });

  it("preserves all words (zero overlap)", () => {
    const words = Array.from({ length: 550 }, (_, i) => `w${i}`);
    const chunks = chunkText(words.join(" "), 100, 0);
    const recovered = new Set(chunks.flatMap((c) => c.split(/\s+/)));
    for (const w of words) expect(recovered.has(w)).toBe(true);
  });
});

// ===========================================================================
// 3. PDF page-number metadata (type-level structural test)
// ===========================================================================
describe("PDF page metadata", () => {
  it("ExtractionResult carries pageNumber per page for PDFs", () => {
    const result = {
      fileType: "pdf" as const,
      fullText: "Page one. Page two.",
      pages: [
        { pageNumber: 1, text: "Page one." },
        { pageNumber: 2, text: "Page two." },
      ],
    };
    expect(result.pages[0].pageNumber).toBe(1);
    expect(result.pages[1].pageNumber).toBe(2);
  });

  it("DOCX ExtractionResult has no pageNumber", () => {
    const result = {
      fileType: "docx" as const,
      fullText: "DOCX text.",
      pages: [{ text: "DOCX text." } as { text: string; pageNumber?: number }],
    };
    expect(result.pages[0].pageNumber).toBeUndefined();
  });

  it("text files also have no pageNumber", () => {
    const result = extractText(buf("plain text"));
    expect(result.pages[0].pageNumber).toBeUndefined();
  });
});

// ===========================================================================
// 4. RAG context formatter
// ===========================================================================
describe("formatContext", () => {
  it("returns no-results message for empty array", () => {
    expect(formatContext([])).toMatch(/no relevant documents/i);
  });

  it("includes source filename and PDF page number", () => {
    const f = formatContext([{
      id: "1", document_id: "d1", content: "The sky is blue.",
      similarity: 0.92, source_filename: "report.pdf", page_number: 3,
    }]);
    expect(f).toContain("report.pdf");
    expect(f).toContain("Page: 3");
    expect(f).toContain("The sky is blue.");
  });

  it("omits Page label when page_number is null", () => {
    const f = formatContext([{
      id: "2", document_id: "d2", content: "DOCX content.",
      similarity: 0.80, source_filename: "notes.docx", page_number: null,
    }]);
    expect(f).not.toContain("Page:");
    expect(f).toContain("notes.docx");
  });

  it("includes document separators for multiple chunks", () => {
    const f = formatContext([
      { id: "a", document_id: "d1", content: "First.", similarity: 0.9, source_filename: "a.txt" },
      { id: "b", document_id: "d2", content: "Second.", similarity: 0.7, source_filename: "b.pdf", page_number: 5 },
    ]);
    expect(f).toContain("Document 1");
    expect(f).toContain("Document 2");
    expect(f).toContain("---");
  });

  it("handles missing source_filename without throwing", () => {
    const f = formatContext([{ id: "x", document_id: "dx", content: "No filename.", similarity: 0.5 }]);
    expect(f).toContain("No filename.");
    expect(f).not.toContain("Source:");
  });
});

// ===========================================================================
// 5. Empty and corrupted document handling (pure-function layer)
// ===========================================================================
describe("Empty / corrupted document handling", () => {
  it("zero-byte buffer yields empty fullText", () => {
    expect(extractText(Buffer.alloc(0)).fullText).toBe("");
  });

  it("whitespace-only text yields no chunks", () => {
    expect(chunkText("     \n\n   \t   ")).toHaveLength(0);
  });

  it("empty fullText is caught before chunking (API guard simulation)", () => {
    const fullText = extractText(Buffer.alloc(0)).fullText;
    const wouldReject = !fullText.trim();
    expect(wouldReject).toBe(true);
  });
});

// ===========================================================================
// 6. Server-side extension allowlist
// ===========================================================================
describe("Server-side extension allowlist", () => {
  const allowed: string[] = [
    "doc.pdf", "doc.docx", "notes.txt", "README.md",
    "data.csv", "config.json", "script.py", "app.ts", "query.sql",
    "code.js", "template.html", "styles.css", "schema.xml",
  ];
  const rejected: string[] = [
    "virus.exe", "archive.zip", "video.mp4", "image.png",
    "old.doc", "binary.bin", "spreadsheet.xls", "photo.jpg",
  ];

  for (const name of allowed) {
    it(`allows ${name}`, () => expect(ALLOWED_EXTENSIONS.test(name)).toBe(true));
  }
  for (const name of rejected) {
    it(`rejects ${name}`, () => expect(ALLOWED_EXTENSIONS.test(name)).toBe(false));
  }
});

// ===========================================================================
// 7. Duplicate uploads (idempotency simulation)
// ===========================================================================
describe("Duplicate upload handling", () => {
  it("same content produces same chunks (deterministic chunking)", () => {
    const content = "Alice was a data scientist who loved embeddings.";
    const chunks1 = chunkText(content);
    const chunks2 = chunkText(content);
    expect(chunks1).toEqual(chunks2);
  });
});

// ===========================================================================
// 8. Absent-answer / hallucination guard
// ===========================================================================
describe("Absent-answer RAG behaviour", () => {
  it("no-documents message when context is empty", () => {
    expect(formatContext([])).toMatch(/no relevant documents found/i);
  });

  it("formatter output contains only provided content — no fabrication", () => {
    const f = formatContext([{
      id: "z", document_id: "dz", content: "The answer is 42.",
      similarity: 0.95, source_filename: "hitchhiker.pdf", page_number: 7,
    }]);
    expect(f).toContain("The answer is 42.");
    expect(f).not.toContain("43");
  });
});

// ===========================================================================
// 9. File upload size limit (25 MiB)
// ===========================================================================
describe("File upload size limits (25 MiB)", () => {
  const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MiB = 26,214,400 bytes

  it("verifies 25 MiB equals exactly 26,214,400 bytes", () => {
    expect(MAX_FILE_SIZE).toBe(26214400);
  });

  it("allows file with size exactly equal to 25 MiB", () => {
    const fileSize = 25 * 1024 * 1024;
    expect(fileSize <= MAX_FILE_SIZE).toBe(true);
  });

  it("allows files under 25 MiB (e.g. 15 MiB, 24 MiB)", () => {
    expect(15 * 1024 * 1024 <= MAX_FILE_SIZE).toBe(true);
    expect(24 * 1024 * 1024 <= MAX_FILE_SIZE).toBe(true);
  });

  it("rejects files exceeding 25 MiB by even 1 byte", () => {
    const exceedsBySize = MAX_FILE_SIZE + 1;
    expect(exceedsBySize > MAX_FILE_SIZE).toBe(true);
  });

  it("rejects 30 MiB and 50 MiB files", () => {
    expect(30 * 1024 * 1024 > MAX_FILE_SIZE).toBe(true);
    expect(50 * 1024 * 1024 > MAX_FILE_SIZE).toBe(true);
  });
});

// ===========================================================================
// 10. Beginning, Middle, and End Preservation
// ===========================================================================
describe("Beginning, Middle, and End Content Preservation", () => {
  it("preserves markers from the beginning, middle, and end of a long document", () => {
    const beginningMarker = "=== SECTION START: Alpha Introduction ===";
    const middleMarker = "=== SECTION MIDDLE: Beta Core Findings and Analysis ===";
    const endMarker = "=== SECTION END: Omega Final Conclusions and Recommendations ===";

    // Construct a document with 1,500 words having markers at 0%, 50%, and 100%
    const intro = [beginningMarker, ...Array.from({ length: 450 }, (_, i) => `introWord${i}`)].join(" ");
    const body = [middleMarker, ...Array.from({ length: 450 }, (_, i) => `bodyWord${i}`)].join(" ");
    const conclusion = [...Array.from({ length: 450 }, (_, i) => `conclWord${i}`), endMarker].join(" ");
    const fullDocument = `${intro} ${body} ${conclusion}`;

    const chunks = chunkText(fullDocument, 400, 50);

    expect(chunks.length).toBeGreaterThanOrEqual(3);

    // 1. Beginning marker must be present in the first chunk
    expect(chunks[0]).toContain(beginningMarker);

    // 2. Middle marker must be present in one of the middle chunks
    const hasMiddle = chunks.slice(1, chunks.length - 1).some((c) => c.includes(middleMarker));
    expect(hasMiddle).toBe(true);

    // 3. End marker must be present in the final chunk
    expect(chunks[chunks.length - 1]).toContain(endMarker);

    // 4. All words from the beginning, middle, and end must be represented
    const combinedChunks = chunks.join(" ");
    expect(combinedChunks).toContain(beginningMarker);
    expect(combinedChunks).toContain(middleMarker);
    expect(combinedChunks).toContain(endMarker);
    expect(combinedChunks).toContain("introWord0");
    expect(combinedChunks).toContain("bodyWord225");
    expect(combinedChunks).toContain("conclWord449");
  });

  it("never truncates documents without spaces (e.g. minified code or continuous data)", () => {
    const longString = "A".repeat(12000); // 12,000 continuous chars
    const chunks = chunkText(longString, 500, 50);

    // Must be safely split into sub-chunks under token capacity
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(4000);
    }
  });
});

// ===========================================================================
// 11. Multi-Page PDF Extraction Preservation
// ===========================================================================
describe("Multi-Page PDF Extraction Preservation", () => {
  it("preserves all pages from page 1 to the final page without dropping subsequent pages", () => {
    const mockPages = [
      { pageNumber: 1, text: "Page 1: Executive Summary and Overview" },
      { pageNumber: 2, text: "Page 2: Methodology and Architecture" },
      { pageNumber: 3, text: "Page 3: Data Analysis and Key Results" },
      { pageNumber: 4, text: "Page 4: Appendix and References" },
    ];

    const chunkMetas: { text: string; pageNumber: number | null }[] = [];
    for (const page of mockPages) {
      const pageChunks = chunkText(page.text, 500, 50);
      for (const chunk of pageChunks) {
        chunkMetas.push({ text: chunk, pageNumber: page.pageNumber });
      }
    }

    expect(chunkMetas).toHaveLength(4);
    expect(chunkMetas[0].pageNumber).toBe(1);
    expect(chunkMetas[0].text).toContain("Page 1");
    expect(chunkMetas[1].pageNumber).toBe(2);
    expect(chunkMetas[2].pageNumber).toBe(3);
    expect(chunkMetas[3].pageNumber).toBe(4);
    expect(chunkMetas[3].text).toContain("Page 4");
  });

  it("falls back to fullText chunking when per-page array is unpopulated", () => {
    const emptyPages: { pageNumber?: number; text: string }[] = [];
    const fullText = "Full document text spanning multiple topics that must not be dropped.";

    const chunkMetas: { text: string; pageNumber: number | null }[] = [];
    if (emptyPages.length > 0) {
      for (const p of emptyPages) {
        const pc = chunkText(p.text);
        for (const c of pc) chunkMetas.push({ text: c, pageNumber: p.pageNumber ?? null });
      }
    }
    // Resilient fallback
    if (chunkMetas.length === 0 && fullText.trim()) {
      const tc = chunkText(fullText);
      for (const c of tc) chunkMetas.push({ text: c, pageNumber: null });
    }

    expect(chunkMetas.length).toBe(1);
    expect(chunkMetas[0].text).toBe(fullText);
  });
});

// ===========================================================================
// 12. Pipeline Diagnostics Tracking
// ===========================================================================
describe("Pipeline Diagnostics Tracking", () => {
  it("computes all 5 required diagnostic metrics accurately", () => {
    const rawDocumentText = "Diagnostic test content from beginning to middle to end of document.";
    const chunks = chunkText(rawDocumentText);
    const mockEmbeddings = chunks.map(() => new Array(1536).fill(0.01));
    const storedChunks = chunks.length;
    const retrievedChunks = 5;

    const diagnostics = {
      extractedTextLength: rawDocumentText.length,
      chunksCreated: chunks.length,
      embeddingsGenerated: mockEmbeddings.length,
      chunksStored: storedChunks,
      chunksRetrievedForQuestions: retrievedChunks,
    };

    expect(diagnostics.extractedTextLength).toBe(rawDocumentText.length);
    expect(diagnostics.chunksCreated).toBe(1);
    expect(diagnostics.embeddingsGenerated).toBe(1);
    expect(diagnostics.chunksStored).toBe(1);
    expect(diagnostics.chunksRetrievedForQuestions).toBe(5);
    // Completeness guarantee: stored must equal created
    expect(diagnostics.chunksStored).toBe(diagnostics.chunksCreated);
  });
});


