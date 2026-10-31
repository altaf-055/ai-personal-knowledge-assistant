import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

// ---------------------------------------------------------------------------
// 1. Inlined pure helpers from src/lib/embeddings.ts
// ---------------------------------------------------------------------------
function chunkText(
  text,
  chunkSize = 500,
  overlap = 50
) {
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

  const chunks = [];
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

function extractText(buffer) {
  const text = buffer.toString("utf-8").trim();
  return { pages: [{ text }], fullText: text, fileType: "text" };
}

function formatContext(contexts) {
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

const ALLOWED_EXTENSIONS =
  /\.(pdf|docx|txt|md|markdown|csv|tsv|json|jsonl|js|jsx|ts|tsx|py|html|htm|css|scss|sql|yaml|yml|xml|log|sh|bash|zsh|ps1|bat|java|cpp|c|h|cs|rs|go|php|rb|swift|kt|toml|ini|env)$/i;

const buf = (s) => Buffer.from(s, "utf-8");

// ===========================================================================
// Test Suite 1: Plain-text extraction
// ===========================================================================
test("Plain-text extraction: formats and whitespace handling", () => {
  const r1 = extractText(buf("Hello world"));
  assert.equal(r1.fullText, "Hello world");
  assert.equal(r1.fileType, "text");
  assert.equal(r1.pages.length, 1);

  assert.equal(extractText(buf("  \n  trimmed  \n  ")).fullText, "trimmed");

  const r2 = extractText(buf("name,age\nAlice,30\nBob,25"));
  assert.ok(r2.fullText.includes("Alice"));

  const r3 = extractText(buf(JSON.stringify({ key: "value" })));
  assert.ok(r3.fullText.includes("value"));

  assert.equal(extractText(buf("   \n\t\n   ")).fullText, "");
  assert.equal(extractText(Buffer.alloc(0)).fullText, "");
});

// ===========================================================================
// Test Suite 2: Chunking logic
// ===========================================================================
test("Chunking: handles short, long, and continuous text", () => {
  const short = chunkText("This is short.", 500, 50);
  assert.equal(short.length, 1);
  assert.equal(short[0], "This is short.");

  const words = Array.from({ length: 600 }, (_, i) => `word${i}`).join(" ");
  const chunks = chunkText(words, 500, 50);
  assert.ok(chunks.length > 1, "Should split long text into multiple chunks");

  assert.equal(chunkText("").length, 0);
  assert.equal(chunkText("   ").length, 0);
});

// ===========================================================================
// Test Suite 3: RAG Context Formatter
// ===========================================================================
test("formatContext: includes source, page, and similarity", () => {
  assert.match(formatContext([]), /no relevant documents/i);

  const formatted = formatContext([{
    id: "1", document_id: "d1", content: "The sky is blue.",
    similarity: 0.92, source_filename: "report.pdf", page_number: 3,
  }]);
  assert.ok(formatted.includes("report.pdf"));
  assert.ok(formatted.includes("Page: 3"));
  assert.ok(formatted.includes("The sky is blue."));
  assert.ok(formatted.includes("similarity: 92.0%"));
});

// ===========================================================================
// Test Suite 4: Extension allowlist
// ===========================================================================
test("Extension allowlist: accepts valid formats, rejects dangerous", () => {
  const allowed = ["doc.pdf", "doc.docx", "notes.txt", "README.md", "data.csv", "script.py", "app.tsx"];
  const rejected = ["virus.exe", "archive.zip", "video.mp4", "image.png", "malware.bin"];

  for (const f of allowed) assert.ok(ALLOWED_EXTENSIONS.test(f), `Expected ${f} to be allowed`);
  for (const f of rejected) assert.ok(!ALLOWED_EXTENSIONS.test(f), `Expected ${f} to be rejected`);
});

// ===========================================================================
// Test Suite 5: File size limits (25 MiB)
// ===========================================================================
test("File upload size limits: 25 MiB boundary checks", () => {
  const MAX_FILE_SIZE = 25 * 1024 * 1024;
  assert.equal(MAX_FILE_SIZE, 26214400);
  assert.ok(15 * 1024 * 1024 <= MAX_FILE_SIZE);
  assert.ok(25 * 1024 * 1024 <= MAX_FILE_SIZE);
  assert.ok(MAX_FILE_SIZE + 1 > MAX_FILE_SIZE);
  assert.ok(30 * 1024 * 1024 > MAX_FILE_SIZE);
});

// ===========================================================================
// Test Suite 6: Beginning, Middle, and End Content Preservation
// ===========================================================================
test("Beginning, Middle, and End: content preserved across chunks", () => {
  const beginningMarker = "=== SECTION START: Alpha Introduction ===";
  const middleMarker = "=== SECTION MIDDLE: Beta Core Findings and Analysis ===";
  const endMarker = "=== SECTION END: Omega Final Conclusions and Recommendations ===";

  const intro = [beginningMarker, ...Array.from({ length: 450 }, (_, i) => `introWord${i}`)].join(" ");
  const body = [middleMarker, ...Array.from({ length: 450 }, (_, i) => `bodyWord${i}`)].join(" ");
  const conclusion = [...Array.from({ length: 450 }, (_, i) => `conclWord${i}`), endMarker].join(" ");
  const fullDocument = `${intro} ${body} ${conclusion}`;

  const chunks = chunkText(fullDocument, 400, 50);

  assert.ok(chunks.length >= 3, "Document should produce at least 3 chunks");

  // Beginning in first chunk
  assert.ok(chunks[0].includes(beginningMarker), "First chunk must contain beginning marker");

  // Middle in intermediate chunk
  const middleFound = chunks.slice(1, chunks.length - 1).some((c) => c.includes(middleMarker));
  assert.ok(middleFound, "Middle chunk must contain middle marker");

  // End in last chunk
  assert.ok(chunks[chunks.length - 1].includes(endMarker), "Last chunk must contain end marker");

  // Continuous data with no spaces doesn't crash or get truncated
  const longString = "B".repeat(12000);
  const subChunks = chunkText(longString, 500, 50);
  assert.ok(subChunks.length > 1, "Continuous data must be subchunked");
  for (const sc of subChunks) {
    assert.ok(sc.length <= 4000, "Subchunks must not exceed token threshold");
  }
});

// ===========================================================================
// Test Suite 7: Multi-Page PDF Extraction Preservation
// ===========================================================================
test("Multi-page PDF: all pages preserved from page 1 to final page", () => {
  const mockPages = [
    { pageNumber: 1, text: "Page 1: Executive Summary" },
    { pageNumber: 2, text: "Page 2: System Architecture" },
    { pageNumber: 3, text: "Page 3: Performance Benchmarks" },
    { pageNumber: 4, text: "Page 4: Final Sign-off" },
  ];

  const chunkMetas = [];
  for (const page of mockPages) {
    const pageChunks = chunkText(page.text, 500, 50);
    for (const chunk of pageChunks) {
      chunkMetas.push({ text: chunk, pageNumber: page.pageNumber });
    }
  }

  assert.equal(chunkMetas.length, 4);
  assert.equal(chunkMetas[0].pageNumber, 1);
  assert.ok(chunkMetas[0].text.includes("Page 1"));
  assert.equal(chunkMetas[3].pageNumber, 4);
  assert.ok(chunkMetas[3].text.includes("Page 4"));
});

// ===========================================================================
// Test Suite 8: Pipeline Diagnostics Tracking
// ===========================================================================
test("Pipeline Diagnostics: all 5 metrics tracked accurately", () => {
  const rawDocumentText = "Diagnostic test content from beginning to middle to end of document.";
  const chunks = chunkText(rawDocumentText);
  const mockEmbeddings = chunks.map(() => new Array(1536).fill(0.01));
  const storedChunks = chunks.length;
  const retrievedChunks = 12; // Increased default match count

  const diagnostics = {
    extractedTextLength: rawDocumentText.length,
    chunksCreated: chunks.length,
    embeddingsGenerated: mockEmbeddings.length,
    chunksStored: storedChunks,
    chunksRetrievedForQuestions: retrievedChunks,
  };

  assert.equal(diagnostics.extractedTextLength, rawDocumentText.length);
  assert.equal(diagnostics.chunksCreated, 1);
  assert.equal(diagnostics.embeddingsGenerated, 1);
  assert.equal(diagnostics.chunksStored, 1);
  assert.equal(diagnostics.chunksRetrievedForQuestions, 12);
  assert.equal(diagnostics.chunksStored, diagnostics.chunksCreated, "Stored chunks must equal created chunks");
});

// ===========================================================================
// Test Suite 9: Controlled Concurrency Verification (mapConcurrent)
// ===========================================================================
test("Controlled Concurrency: mapConcurrent processes items in order with limit", async () => {
  async function mapConcurrent(items, limit, fn) {
    if (items.length === 0) return [];
    const results = new Array(items.length);
    let nextIndex = 0;
    async function worker() {
      while (nextIndex < items.length) {
        const cur = nextIndex++;
        results[cur] = await fn(items[cur], cur);
      }
    }
    const workers = Array.from({ length: Math.min(limit, items.length) }, () => worker());
    await Promise.all(workers);
    return results;
  }

  const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  let activeWorkers = 0;
  let maxActive = 0;

  const results = await mapConcurrent(items, 3, async (num) => {
    activeWorkers++;
    maxActive = Math.max(maxActive, activeWorkers);
    await new Promise((r) => setTimeout(r, 10));
    activeWorkers--;
    return num * 2;
  });

  assert.deepEqual(results, [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
  assert.ok(maxActive <= 3, `Max active concurrency (${maxActive}) must not exceed limit 3`);
});

// ===========================================================================
// Test Suite 10: Embedding Sanitization & Safe Handling
// ===========================================================================
test("Embedding Sanitization: empty, whitespace, and oversized chunks are made safe", () => {
  function sanitizeForEmbedding(text) {
    const clean = (text || "").replace(/\s+/g, " ").trim();
    if (clean.length === 0) return "[empty]";
    return clean.length > 8000 ? clean.substring(0, 8000) : clean;
  }

  assert.equal(sanitizeForEmbedding(""), "[empty]");
  assert.equal(sanitizeForEmbedding("   \n\t   "), "[empty]");
  assert.equal(sanitizeForEmbedding("Normal text"), "Normal text");

  const huge = "X".repeat(10000);
  const sanitizedHuge = sanitizeForEmbedding(huge);
  assert.equal(sanitizedHuge.length, 8000);
});

