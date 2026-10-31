export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
  conversation_id: string;
}

export interface Document {
  id: string;
  name: string;
  type: string;
  size: number;
  content?: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  title: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface RetrievedContext {
  id: string;
  document_id: string;
  content: string;
  similarity: number;
  /** PDF page number (1-based). Present only for PDF chunks. */
  page_number?: number | null;
  /** Original filename of the source document */
  source_filename?: string | null;
}

