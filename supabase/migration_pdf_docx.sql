-- Migration: Add PDF/DOCX metadata columns to document_chunks
-- Run this in your Supabase SQL editor AFTER applying the original migration.sql
--
-- Changes:
--   document_chunks.page_number     — stores the 1-based PDF page number (NULL for non-PDF)
--   document_chunks.source_filename — stores the original uploaded filename for citation accuracy
--
-- The match_documents() function return signature is unchanged; these columns are
-- used only when inserting new chunks and when building UI citation displays.

ALTER TABLE document_chunks
  ADD COLUMN IF NOT EXISTS page_number INTEGER DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS source_filename TEXT DEFAULT NULL;

-- Index source_filename for fast filtering by document name in future queries
CREATE INDEX IF NOT EXISTS idx_document_chunks_source_filename
  ON document_chunks(source_filename);

-- Update match_documents to also return page_number and source_filename
-- so the RAG retrieval layer can surface them without an extra JOIN.
CREATE OR REPLACE FUNCTION match_documents_v2(
  query_embedding vector(1536),
  match_count INT DEFAULT 5,
  filter_user_id UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  document_id UUID,
  content TEXT,
  similarity FLOAT,
  page_number INTEGER,
  source_filename TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  RETURN QUERY
  SELECT
    dc.id,
    dc.document_id,
    dc.content,
    1 - (dc.embedding <=> query_embedding) AS similarity,
    dc.page_number,
    dc.source_filename
  FROM document_chunks dc
  WHERE dc.user_id = filter_user_id
  ORDER BY dc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
