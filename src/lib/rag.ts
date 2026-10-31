import { createClient } from "@/lib/supabase/server";
import { generateEmbedding } from "@/lib/embeddings";
import type { RetrievedContext } from "@/types";

/**
 * Retrieve relevant document chunks for a given query using semantic vector search.
 * Generates an embedding for the query and uses Supabase's match_documents_v2 RPC.
 *
 * Enriched with page_number and source_filename metadata for citation accuracy.
 * Default matchCount increased to 12 to provide comprehensive coverage across
 * the beginning, middle, and end of indexed documents.
 */
export async function retrieveContext(
  query: string,
  userId: string,
  matchCount: number = 12,
  similarityThreshold: number = 0.15
): Promise<RetrievedContext[]> {
  const supabase = await createClient();

  if (!query || !query.trim()) {
    return [];
  }

  // Generate embedding for the query
  const queryEmbedding = await generateEmbedding(query);

  // Call the match_documents_v2 RPC function (falls back to match_documents if needed)
  let { data, error } = await supabase.rpc("match_documents_v2", {
    query_embedding: queryEmbedding,
    match_count: matchCount,
    filter_user_id: userId,
  });

  if (error) {
    console.warn("[rag] match_documents_v2 failed, falling back to match_documents:", error.message);
    const fallback = await supabase.rpc("match_documents", {
      query_embedding: queryEmbedding,
      match_count: matchCount,
      filter_user_id: userId,
    });
    data = fallback.data;
    error = fallback.error;
  }

  if (error) {
    console.error("[rag] Error retrieving context:", error);
    return [];
  }

  const rawResults = (data || []) as RetrievedContext[];

  // Filter chunks meeting the threshold; if none meet threshold but positive matches exist,
  // retain the top 3 matches so questions about document overviews are answered.
  let filtered = rawResults.filter((ctx) => (ctx.similarity ?? 0) >= similarityThreshold);
  if (filtered.length === 0 && rawResults.length > 0) {
    const positiveMatches = rawResults.filter((ctx) => (ctx.similarity ?? 0) > 0.05);
    if (positiveMatches.length > 0) {
      filtered = positiveMatches.slice(0, 3);
    }
  }

  // Diagnostic logging
  const simScores = filtered.map((c) => `${((c.similarity ?? 0) * 100).toFixed(1)}%`);
  console.log(
    `[Diagnostics:Retrieval] Query: "${query.substring(0, 60)}" | Chunks Retrieved: ${filtered.length}/${rawResults.length} | Scores: [${simScores.join(", ")}]`
  );

  return filtered;
}

/**
 * Format retrieved context into a clear, citation-rich string for the system prompt.
 * Includes document identifier, similarity score, source filename, and page number.
 */
export function formatContext(contexts: RetrievedContext[]): string {
  if (!contexts || contexts.length === 0) {
    return "No relevant documents found in the knowledge base.";
  }

  return contexts
    .map((ctx, i) => {
      const source = ctx.source_filename ? ` | Source: ${ctx.source_filename}` : "";
      const page = ctx.page_number != null ? ` | Page: ${ctx.page_number}` : "";
      const similarity = `similarity: ${(ctx.similarity * 100).toFixed(1)}%`;
      return `[Document ${i + 1}] (${similarity}${source}${page})\n${ctx.content}`;
    })
    .join("\n\n---\n\n");
}
