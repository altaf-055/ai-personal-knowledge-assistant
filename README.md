# 🧠 AI Personal Knowledge Assistant

**Turn disparate documents into a private, grounded, semantic intelligence second brain.**  
Featuring end-to-end Retrieval-Augmented Generation (RAG), HNSW vector indexing, zero-hallucination citations, and enterprise-grade Row-Level Security.

**🚀 Live Demo (Vercel):** [https://ai-personal-knowledge-assistant-9ed4jcv4m-altaf-c74f.vercel.app/chat](https://ai-personal-knowledge-assistant-9ed4jcv4m-altaf-c74f.vercel.app/chat)

<div align="center">

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://ai-personal-knowledge-assistant-9ed4jcv4m-altaf-c74f.vercel.app/chat)
![Next.js 15](https://img.shields.io/badge/Next.js%2015-black?style=for-the-badge&logo=next.js&logoColor=white)
![React 19](https://img.shields.io/badge/React%2019-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript%205.7-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase%20pgvector-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Vercel AI SDK](https://img.shields.io/badge/Vercel%20AI%20SDK-black?style=for-the-badge&logo=vercel&logoColor=white)

[🚀 Live Demo](https://ai-personal-knowledge-assistant-9ed4jcv4m-altaf-c74f.vercel.app/chat) • [Explore Documentation](#-architecture-overview) • [Quickstart Guide](#-installation-guide) • [Supported Formats](#-supported-file-types) • [Security & RLS](#-security--isolation)

</div>

---

## 📑 Table of Contents

- [Project Overview](#-project-overview)
- [Key Features](#-features)
- [Supported File Types](#-supported-file-types)
- [Tech Stack](#-tech-stack)
- [Architecture Overview](#-architecture-overview)
  - [1. Ingestion & Embedding Pipeline](#1-document-ingestion--embedding-pipeline)
  - [2. Semantic Retrieval & Generation Pipeline](#2-semantic-retrieval--rag-pipeline)
  - [3. Grounding & Anti-Hallucination Framework](#3-grounding--anti-hallucination-framework)
  - [4. Security & Isolation](#4-security--isolation)
- [Database Schema & pgvector RPC](#-database-schema--pgvector-rpc)
- [Installation Guide](#-installation-guide)
- [Environment Configuration](#-environment-configuration)
- [Usage Instructions](#-usage-instructions)
- [Testing & Quality Assurance](#-testing--quality-assurance)
- [Screenshots & UI Showcase](#-screenshots-section)
- [Future Roadmap](#-future-improvements)
- [Author & Acknowledgments](#-author)

---

## 💡 Project Overview

In an era of information overload, individuals and teams generate massive amounts of unstructured knowledge across PDFs, Word documents, Markdown notes, research papers, data tables, and codebases. Traditional keyword search often fails because it misses conceptual meaning and synonyms. Standard generative AI models suffer from knowledge cutoffs and hallucinations.

The **AI Personal Knowledge Assistant** bridges this gap by functioning as a high-performance, private **Second Brain**. It indexes your documents using state-of-the-art vector embeddings (Google Gemini / OpenAI), stores high-dimensional vectors inside **Supabase PostgreSQL (`pgvector`)**, and performs **sub-second cosine similarity search** to surface factual, page-accurate, source-backed answers.

### What Makes This System Unique:
1. **Strict Grounding:** The assistant will **never guess** or invent facts. If the answer cannot be supported by your uploaded documents, it explicitly tells you.
2. **Page-Accurate Citations:** Every response comes formatted with document names, exact PDF page numbers, confidence levels (High, Medium, Low), and supporting excerpts.
3. **High File Capacity (25 MiB):** Seamlessly handles books, technical specifications, and massive datasets with controlled batching and memory-efficient streaming.
4. **Zero-Lockin Model Routing:** Automatically leverages free Google Gemini or OpenRouter models with smart fallbacks to OpenAI GPT-4o-mini.

---

## 🌟 Features

### 🔍 Retrieval-Augmented Generation (RAG) Architecture
* **Sliding Window Chunking:** Documents are broken into 500-word segments with a 15% sliding window overlap to maintain contextual continuity across chunk boundaries.
* **1536-Dimensional Embeddings:** Embedded via `gemini-embedding-001` (with `outputDimensionality: 1536`) or OpenAI `text-embedding-3-small`.
* **Sub-Batch Concurrency Control:** Ingestion batches are processed via `mapConcurrent` with 3 parallel workers, ensuring lightning-fast uploads without hitting rate limits or memory bottlenecks.

### 🛡️ Source-Backed Answers & Anti-Hallucination
* **Verifiable Evidence:** Answers are structured into three discrete sections:
  * `### Answer`: Clear, synthesized response derived strictly from the text.
  * `### Evidence`: Document name and 1-based page number (e.g. `Architecture_Spec.pdf Page 14`).
  * `### Confidence`: High, Medium, or Low evaluation based on source presence.
* **Hallucination Circuit Breaker:** When evidence is missing, the system outputs:
  > *"I searched the available documents but could not find information about this topic."*

### 🔐 Production-Grade Supabase Auth & Security
* **Email & Password Authentication:** Pure Supabase Auth without third-party OAuth bloat.
* **Session Persistence:** Managed using `@supabase/ssr` cookies across client and server components.
* **Edge Route Protection:** Next.js middleware guards private workspaces (`/dashboard`, `/chat`, `/documents`, `/analytics`, `/settings`) and redirects unauthenticated traffic to `/login`.
* **Row-Level Security (RLS):** Strict PostgreSQL policies ensure that users can only search, read, and delete their own files and conversation history.

### 📊 Real-Time Analytics & Workspace Management
* **Document Library:** View storage size, chunk counts, extraction status, and deletion controls.
* **Conversation Threads:** Manage multiple concurrent research chats with markdown formatting and citation chips.
* **Usage Dashboard:** Real-time analytics tracking query count, vector dimensions, and storage utilization.

---

## 📂 Supported File Types

The ingestion engine features a modular, format-specific extraction layer ([`src/lib/document-extractor.ts`](src/lib/document-extractor.ts)) supporting files up to **25 MiB**:

| Format | Extension | Extractor Engine | Metadata Captured |
| :--- | :---: | :--- | :--- |
| **PDF Documents** | `.pdf` | `pdf-parse` v2 stream extractor | Page count, text, **1-based page boundaries** |
| **Word Documents** | `.docx`, `.doc` | `mammoth` XML parser | Full text, paragraph headings, table structures |
| **Markdown** | `.md`, `.markdown` | UTF-8 Stream Decoder | Headings, code blocks, checklists |
| **Plain Text** | `.txt` | UTF-8 Stream Decoder | Unstructured text, logs, transcripts |
| **Spreadsheets / Data** | `.csv`, `.tsv` | Structured UTF-8 Parser | Row/column records, tabular relationships |
| **Structured Data** | `.json` | Schema-aware JSON reader | Key-value hierarchies, configuration objects |
| **Source Code** | `.js`, `.ts`, `.tsx`, `.py`, `.sql`, `.html`, `.css`, `.sh`, `.yml` | Syntax-preserving UTF-8 stream | Function definitions, classes, comments |

---

## 🛠️ Tech Stack

### Frontend & UI
* **Framework:** [Next.js 15.5](https://nextjs.org/) (App Router, Turbopack, Server Actions)
* **Library:** [React 19](https://react.dev/)
* **Styling:** [Tailwind CSS 3.4](https://tailwindcss.com/) with custom dark-mode glassmorphic theme
* **Animations:** [Framer Motion 14](https://www.framer.com/motion/)
* **Icons:** [Lucide React](https://lucide.dev/)
* **Data Visualization:** [Recharts 3.10](https://recharts.org/)
* **Markdown Rendering:** `react-markdown` with `remark-gfm` for syntax-highlighted citations

### Backend & AI
* **AI Orchestration:** [Vercel AI SDK 6.0](https://sdk.vercel.ai/) (`streamText`, `embed`, `embedMany`)
* **Embedding Models:** 
  * Google Gemini `gemini-embedding-001` (1536-dim output)
  * OpenAI `text-embedding-3-small`
* **Chat LLMs:**
  * OpenRouter free tier (`nvidia/nemotron-3.5-lightning:free`, `liquid/lfm-2.5-2.6b:free` with auto-fallback)
  * OpenAI `gpt-4o-mini`
  * Google Gemini `gemini-1.5-flash` / `gemini-1.5-pro`
* **Parsing Utilities:** `pdf-parse`, `mammoth`

### Database & Infrastructure
* **Database:** [PostgreSQL 15+](https://www.postgresql.org/) hosted on [Supabase](https://supabase.com/)
* **Vector Engine:** `pgvector` extension with Cosine Distance (`<=>`) indexing
* **Authentication:** Supabase Auth with `@supabase/ssr` HttpOnly cookies
* **Access Control:** PostgreSQL Row Level Security (RLS)

---

## 🏗️ Architecture Overview

### 1. Document Ingestion & Embedding Pipeline

```mermaid
flowchart TD
    A["User Uploads Document<br/>(PDF, DOCX, TXT, MD, CSV, JSON, Code)"] --> B["API Route: /api/documents<br/>(Max 25 MiB Validation)"]
    B --> C["document-extractor.ts<br/>Format Dispatcher"]
    
    C -->|PDF| D1["pdf-parse<br/>Page-Preserving Extraction"]
    C -->|DOCX| D2["mammoth<br/>Text & Tables Extraction"]
    C -->|Text/Code| D3["UTF-8 Stream Decoder"]
    
    D1 & D2 & D3 --> E["chunkText()<br/>Sliding Window (500 words, 15% overlap)"]
    E --> F["mapConcurrent() Sub-Batching<br/>(40 chunks / batch, 3 parallel workers)"]
    
    F --> G{"Embedding Engine"}
    G -->|Primary| H1["Google Gemini<br/>gemini-embedding-001 (1536-dim)"]
    G -->|Fallback| H2["OpenAI / OpenRouter<br/>text-embedding-3-small (1536-dim)"]
    
    H1 & H2 --> I["PostgreSQL: document_chunks<br/>(Insert vector, content, page_number, source_filename)"]
    I --> J["HNSW Vector Index Updated"]
```

---

### 2. Semantic Retrieval & RAG Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor User as User
    participant Client as Next.js Client
    participant ChatAPI as /api/chat Route
    participant Embedder as Embedding Service
    participant Supabase as Supabase pgvector
    participant LLM as Language Model (Vercel AI SDK)

    User->>Client: Ask question: "What is our Q3 retention rate?"
    Client->>ChatAPI: POST /api/chat (query, conversationId)
    ChatAPI->>Embedder: Generate 1536-dim query embedding
    Embedder-->>ChatAPI: Return vector float[1536]
    ChatAPI->>Supabase: RPC match_documents_v2(query_vec, match_count=12, user_id)
    Note over Supabase: Computes Cosine Distance (1 - <=> )<br/>Filters by user_id via RLS
    Supabase-->>ChatAPI: Return top chunks + page_number + source_filename
    ChatAPI->>ChatAPI: Filter threshold (similarity >= 0.15) & format context
    ChatAPI->>LLM: Stream prompt (System instructions + Document Library + Chunks)
    LLM-->>Client: Stream markdown answer + Evidence + Confidence rating
    Client-->>User: Render real-time response with interactive citation badges
```

---

### 3. Grounding & Anti-Hallucination Framework

To ensure 100% compliance during academic and technical evaluations, the assistant prompt implements strict boundaries:

```
=== USER'S DOCUMENT LIBRARY ===
- Architecture_v2.pdf (14.2 MB)
- api_spec.json (1.1 MB)

=== RETRIEVED CONTEXT ===
[Document 1] (similarity: 89.4% | Source: Architecture_v2.pdf | Page: 14)
"Vector embeddings are generated using text-embedding-3-small with a 15% sliding window..."

Answer strictly following this schema:
### Answer
<Clear factual answer derived only from context>

### Evidence
- Source: Architecture_v2.pdf Page 14
- Relevance: Explicitly defines embedding model and overlap percentage

### Confidence
High
```

---

### 4. Security & Isolation

* **Isolated User Context:** Every document chunk is stamped with the user's `auth.uid()`.
* **PostgreSQL RLS Enforcement:** Even if a malicious request attempts to inject another user's UUID, Supabase drops the operation at the database engine level:
  ```sql
  CREATE POLICY "Users can CRUD own documents" ON documents
    FOR ALL USING (auth.uid() = user_id);
  ```
* **No Secret Leakage:** All API keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, Supabase Service keys) remain strictly on the server and are never sent to the browser.

---

## 🗄️ Database Schema & pgvector RPC

The system requires two PostgreSQL tables and an optimized vector matching procedure.

```sql
-- 1. Enable pgvector
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

-- 2. Documents table
CREATE TABLE IF NOT EXISTS documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  size INTEGER NOT NULL,
  content TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 3. Document chunks with vector embeddings
CREATE TABLE IF NOT EXISTS document_chunks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  embedding vector(1536),
  chunk_index INTEGER NOT NULL,
  page_number INTEGER DEFAULT NULL,
  source_filename TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 4. High-performance cosine similarity matching RPC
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
```

---

## 🚀 Installation Guide

### Prerequisites
* **Node.js:** v20.18.0 or higher
* **Package Manager:** `npm`, `pnpm`, or `yarn`
* **Supabase Project:** Free tier at [supabase.com](https://supabase.com/)

### Step 1: Clone the Repository
```bash
git clone https://github.com/altaf-055/ai-personal-knowledge-assistant.git
cd ai-personal-knowledge-assistant
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Set Up Database & Migrations
1. Open your Supabase Project Dashboard &rarr; **SQL Editor**.
2. Run the queries inside [`supabase/migration.sql`](supabase/migration.sql).
3. Run the metadata migration inside [`supabase/migration_pdf_docx.sql`](supabase/migration_pdf_docx.sql).

---

## ⚙️ Environment Configuration

Create a `.env.local` file in the root of the `ai-knowledge-assistant` folder:

```bash
cp .env.local.example .env.local
```

Populate the variables with your credentials:

```ini
# Supabase Configuration (Settings -> API)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Google Gemini API Key (100% Free for embeddings from https://aistudio.google.com)
GEMINI_API_KEY=AIzaSy...

# OpenRouter / OpenAI Key (For chat completions)
OPENAI_API_KEY=OPENAI_API_KEY=YOUR_OPENROUTER_API_KEY
```

> **Note on Free Operation:** You can run this entire application with **$0 in API costs** by using Google Gemini (`gemini-embedding-001` free tier for vector embeddings) and OpenRouter (`nvidia/nemotron-3.5-lightning:free` for chat).

---

## 🖥️ Usage Instructions

### 🌐 Try the Live Hosted Application
Access the deployed application directly on Vercel:  
👉 **[AI Knowledge Assistant](https://ai-personal-knowledge-assistant-9ed4jcv4m-altaf-c74f.vercel.app/chat)**

### Run the Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

### User Flow Walkthrough
1. **Authentication:**
   * Go to `/signup` and register with your Name, Email, and Password.
   * Supabase Auth automatically initializes your session.
2. **Uploading Documents:**
   * Navigate to the **Documents** tab (`/documents`).
   * Drag-and-drop any PDF, DOCX, TXT, MD, CSV, JSON, or code file up to 25 MiB.
   * Watch the real-time processing indicator as text is parsed, chunked, and embedded into pgvector.
3. **Conversing with Documents:**
   * Open the **Chat** tab (`/chat`).
   * Ask natural-language questions such as:
     * *"Summarize the security architecture in section 4."*
     * *"What were the key takeaways from the meeting transcript?"*
     * *"What does the configuration parameter timeout_ms do in api_spec.json?"*
   * Observe verifiable responses with clickable source chips and confidence meters.
4. **Workspace & Analytics:**
   * Visit `/analytics` to review query volume, chunk distribution, and index health.
   * Use the top menu to create separate workspace partitions for different research projects.

---

## 🧪 Testing & Quality Assurance

The codebase includes an automated test suite verifying chunking logic, multi-page PDF preservation, 25 MiB boundary handling, and auth flows:

### Run Pipeline Integration Tests
```bash
npm test
```
**Test Suite Coverage:**
* ✓ Plain-text extraction & whitespace sanitization
* ✓ Sliding window chunking with continuity verification
* ✓ PDF page metadata retention across multi-page boundaries
* ✓ File upload size limit boundary enforcement (25 MiB)
* ✓ Controlled concurrency mapping (`mapConcurrent`)
* ✓ Embedding sanitization for oversized chunks

### Run Live Auth & Button Validation
```bash
node scripts/test-auth-buttons.mjs
```

---

## 📸 Screenshots Section

<div align="center">

### 1. Modern Glassmorphic Authentication
*Sleek dark-mode interface with inspirational quotes carousel, password strength meter, and pure Supabase email/password auth.*

```
┌───────────────────────────────────────────────┬───────────────────────────────────────────────┐
│  🧠 AI Personal Knowledge Assistant          │                  Sign In                      │
│                                               │                                               │
│  Turn Documents Into Intelligence             │  Email Address                                │
│                                               │  [ name@company.com                         ] │
│  ✓ Secure Document Storage                    │                                               │
│  ✓ AI-Powered Search                          │  Password                   Forgot password?  │
│  ✓ Source-Based Answers                       │  [ ••••••••••••              (👁️)          ] │
│  ✓ Fast Knowledge Retrieval                   │                                               │
│                                               │  [✓] Remember me on this device               │
│  "Knowledge is power, but organized           │                                               │
│   knowledge is transformational."             │  [               Sign In →                  ] │
│                                               │                                               │
│  • Enterprise-Grade Security                  │  Don't have an account? Create Account        │
└───────────────────────────────────────────────┴───────────────────────────────────────────────┘
```

### 2. Conversational RAG with Verifiable Citations
*Multi-turn AI assistant streaming synthesized answers backed by explicit source filenames, page numbers, and confidence ratings.*

```
┌───────────────────────────────────────────────────────────────────────────────────────────────┐
│ User: What is the embedding sliding window overlap and which model is utilized?               │
├───────────────────────────────────────────────────────────────────────────────────────────────┤
│ Assistant:                                                                                    │
│                                                                                               │
│ ### Answer                                                                                    │
│ Vector embeddings are produced using the text-embedding-3-small model with a 15% sliding     │
│ window overlap across chunks to preserve cross-boundary semantic relationships.               │
│                                                                                               │
│ ### Evidence                                                                                  │
│ - Source: Architecture_v2.pdf Page 14                                                         │
│ - Relevance: Section 3.2 explicitly details the chunk step size and model dimensionality.     │
│                                                                                               │
│ ### Confidence                                                                                │
│ High                                                                                          │
│                                                                                               │
│ [ 📄 Architecture_v2.pdf (p.14) ]  [ 🟢 99.4% Match ]                                         │
└───────────────────────────────────────────────────────────────────────────────────────────────┘
```

</div>

---

## 🔮 Future Improvements

- [ ] **Multi-Modal Vision Ingestion:** Integrate OCR (Tesseract / Gemini 1.5 Pro Vision) to transcribe scanned PDFs, charts, whiteboard diagrams, and handwritten notes.
- [ ] **Hybrid Search (BM25 + Dense RRF):** Combine PostgreSQL full-text search (`tsvector`) with pgvector dense embeddings using Reciprocal Rank Fusion (RRF) for exact keyword accuracy.
- [ ] **Cross-Encoder Re-Ranking:** Implement a secondary re-ranking pass (e.g. Cohere Rerank or BGE-Reranker) to boost top-3 precision on complex queries.
- [ ] **Cloud Drive Connectors:** One-click automated synchronization with Google Drive, Notion workspaces, GitHub repositories, and OneDrive.
- [ ] **Multi-Tenant Team Workspaces:** Role-Based Access Control (RBAC) enabling teams to share document collections with granular read/write permissions.

---

## 👨‍💻 Author

Developed with care by **Sk Altaf**  
*Specializing in High-Performance Full-Stack Systems, Distributed AI Architectures, and Retrieval-Augmented Generation.*

* **Portfolio / Website:** [Available upon request]
* **GitHub:** [@altaf-055](https://github.com/altaf-055)
* **LinkedIn:** [shaikalthaf-dev](https://www.linkedin.com/in/shaikalthaf-dev)

---

<div align="center">
  <sub>Built with Next.js 15, Supabase pgvector, and Vercel AI SDK. Released under the MIT License.</sub>
</div>

