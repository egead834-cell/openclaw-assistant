-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create documents table for knowledge base
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  embedding vector(1536),
  source_file TEXT NOT NULL,
  file_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- HNSW index for efficient approximate nearest neighbor search
CREATE INDEX IF NOT EXISTS documents_embedding_hnsw_idx
  ON documents
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

-- Index on source_file for hash-based incremental updates
CREATE INDEX IF NOT EXISTS documents_source_file_idx ON documents (source_file);
CREATE INDEX IF NOT EXISTS documents_file_hash_idx ON documents (file_hash);
