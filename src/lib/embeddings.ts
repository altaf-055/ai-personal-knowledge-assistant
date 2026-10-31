import { embed, embedMany, EmbeddingModel } from "ai";
import { createOpenAI } from "@ai-sdk/openai";

// Check available API keys
const geminiApiKey =
  process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;

const openaiApiKey = process.env.OPENAI_API_KEY;
const isOpenRouter = openaiApiKey?.startsWith("sk-or-");

/**
 * Execute an array of async tasks with controlled concurrency.
 * Ensures fast execution without overwhelming external APIs or memory limits.
 */
export async function mapConcurrent<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex++;
      results[currentIndex] = await fn(items[currentIndex], currentIndex);
    }
  }

  const workerCount = Math.min(Math.max(1, limit), items.length);
  const workers = Array.from({ length: workerCount }, () => worker());
  await Promise.all(workers);
  return results;
}

/**
 * Sanitize text for safe embedding generation.
 * Ensures non-empty strings and bounds within the token capacity (max 8,000 chars / ~2,000 tokens).
 */
function sanitizeForEmbedding(text: string): string {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (clean.length === 0) {
    return "[empty]";
  }
  // Gemini text-embedding-001 has 2,048 token limit (~8,000 chars)
  return clean.length > 8000 ? clean.substring(0, 8000) : clean;
}

/**
 * Generate 1536-dimensional embedding using Google Gemini (gemini-embedding-001)
 * with outputDimensionality: 1536 to match the Supabase vector(1536) schema.
 */
async function generateGeminiEmbedding(text: string, apiKey: string): Promise<number[]> {
  const safeText = sanitizeForEmbedding(text);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: { parts: [{ text: safeText }] },
      outputDimensionality: 1536,
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message || "Gemini embedding error");
  if (!data.embedding?.values) {
    throw new Error("Invalid response from Gemini embedding API: missing embedding values");
  }
  return data.embedding.values;
}

async function generateGeminiBatchEmbeddings(texts: string[], apiKey: string): Promise<number[][]> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:batchEmbedContents?key=${apiKey}`;
  const requests = texts.map((t) => ({
    model: "models/gemini-embedding-001",
    content: { parts: [{ text: sanitizeForEmbedding(t) }] },
    outputDimensionality: 1536,
  }));
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requests }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message || "Gemini batch embedding error");
  if (!data.embeddings || !Array.isArray(data.embeddings)) {
    throw new Error("Invalid response from Gemini batch embedding API: missing embeddings array");
  }
  return data.embeddings.map((e: { values: number[] }) => e.values);
}

function getOpenAIEmbeddingModel(): EmbeddingModel {
  if (openaiApiKey) {
    const openai = createOpenAI({
      apiKey: openaiApiKey,
      ...(isOpenRouter ? { baseURL: "https://openrouter.ai/api/v1" } : {}),
    });

    const modelName = isOpenRouter
      ? "openai/text-embedding-3-small"
      : "text-embedding-3-small";

    return openai.embedding(modelName);
  }

  throw new Error(
    "No embedding API key found. Please add GEMINI_API_KEY or OPENAI_API_KEY to your .env.local file."
  );
}

/**
 * Generate an embedding vector for the given text (1536 dimensions).
 * Uses Google Gemini (free) if GEMINI_API_KEY is present, or falls back to OpenRouter/OpenAI.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const safeText = sanitizeForEmbedding(text);
  if (geminiApiKey) {
    try {
      return await generateGeminiEmbedding(safeText, geminiApiKey);
    } catch (err) {
      console.warn("[embeddings] Gemini single embedding failed, falling back to OpenAI/OpenRouter:", err);
    }
  }

  const model = getOpenAIEmbeddingModel();
  const { embedding } = await embed({
    model,
    value: safeText,
  });

  return embedding;
}

/**
 * Internal single batch worker: embeds up to 50 items with retries.
 */
async function embedSingleBatch(
  batch: string[],
  maxRetries: number = 3
): Promise<number[][]> {
  // 1. Try Gemini first if key is configured
  if (geminiApiKey) {
    let attempt = 0;
    while (true) {
      try {
        const embeddings = await generateGeminiBatchEmbeddings(batch, geminiApiKey);
        if (embeddings.length === batch.length) {
          return embeddings;
        }
        throw new Error(`Embedding count mismatch: expected ${batch.length}, got ${embeddings.length}`);
      } catch (err) {
        attempt++;
        if (attempt >= maxRetries) {
          console.warn("[embeddings] Gemini batch embeddings failed, falling back to OpenAI/OpenRouter:", err);
          break;
        }
        await new Promise((r) => setTimeout(r, attempt * 500));
      }
    }
  }

  // 2. Fallback to OpenAI / OpenRouter
  const model = getOpenAIEmbeddingModel();
  const sanitized = batch.map((t) => sanitizeForEmbedding(t));

  let attempt = 0;
  while (true) {
    try {
      const { embeddings } = await embedMany({
        model,
        values: sanitized,
      });
      return embeddings;
    } catch (err) {
      attempt++;
      if (attempt >= maxRetries) {
        throw err;
      }
      const delayMs = attempt * 500;
      console.warn(
        `[embeddings] Batch embedding attempt ${attempt} failed, retrying in ${delayMs}ms:`,
        err instanceof Error ? err.message : err
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

/**
 * Generate embedding vectors in batch for an array of texts (1536 dimensions).
 * Uses controlled concurrency and chunk batching for high throughput.
 */
export async function generateEmbeddings(
  texts: string[],
  maxRetries: number = 3
): Promise<number[][]> {
  if (!texts || texts.length === 0) return [];
  const startTime = Date.now();

  // Split into sub-batches of 40 (safe under Gemini 100 limit & PostgREST limits)
  const SUB_BATCH_SIZE = 40;
  const subBatches: string[][] = [];
  for (let i = 0; i < texts.length; i += SUB_BATCH_SIZE) {
    subBatches.push(texts.slice(i, i + SUB_BATCH_SIZE));
  }

  // Process sub-batches with controlled concurrency (3 parallel requests)
  const batchResults = await mapConcurrent(subBatches, 3, async (batch) => {
    return await embedSingleBatch(batch, maxRetries);
  });

  const flatEmbeddings = batchResults.flat();

  // Diagnostic logging
  const elapsed = Date.now() - startTime;
  console.log(
    `[Diagnostics:Embeddings] Generated ${flatEmbeddings.length}/${texts.length} embeddings across ${subBatches.length} sub-batches in ${elapsed}ms (concurrency: 3)`
  );

  if (flatEmbeddings.length !== texts.length) {
    throw new Error(
      `Embedding generation incomplete: generated ${flatEmbeddings.length} embeddings for ${texts.length} chunks.`
    );
  }

  return flatEmbeddings;
}

/**
 * Split text into overlapping chunks suitable for embedding.
 * Uses a sliding window approach with configurable chunk size and overlap.
 *
 * Guarantees that text from the beginning, middle, and end is completely
 * preserved, never exceeds token/character ceilings, and omits empty chunks.
 */
export function chunkText(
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

  // Handle documents that have no spaces (e.g. minified code, base64, long tokens)
  if (words.length <= chunkSize) {
    const joined = words.join(" ");
    // If the joined text is under 4,000 characters, it fits comfortably in one chunk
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

    // Safety: If any chunk exceeds 6,000 characters, break it down further by characters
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
