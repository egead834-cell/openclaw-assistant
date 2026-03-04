import { Pool } from "pg";
import { readFileSync, readdirSync } from "fs";
import { createHash } from "crypto";
import { join } from "path";
import { OpenAIEmbeddings } from "@langchain/openai";

const CHUNK_SIZE = 800;

function chunkBySection(content: string, sourceFile: string): string[] {
  // Split by markdown headings (##, ###, etc.) or double newlines
  const sections = content.split(/\n(?=#{1,6}\s)/);
  const chunks: string[] = [];

  for (const section of sections) {
    const trimmed = section.trim();
    if (!trimmed) continue;

    if (trimmed.length <= CHUNK_SIZE) {
      chunks.push(trimmed);
    } else {
      // Further split long sections into paragraphs
      const paragraphs = trimmed.split(/\n\n+/);
      let current = "";

      for (const para of paragraphs) {
        if ((current + "\n\n" + para).trim().length > CHUNK_SIZE && current) {
          chunks.push(current.trim());
          current = para;
        } else {
          current = current ? current + "\n\n" + para : para;
        }
      }
      if (current.trim()) {
        chunks.push(current.trim());
      }
    }
  }

  return chunks.filter((c) => c.length > 20);
}

function computeFileHash(content: string): string {
  return createHash("md5").update(content).digest("hex");
}

async function seed() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is required");
  }

  const pool = new Pool({ connectionString: databaseUrl });

  // Configure embeddings via OpenAI-compatible API (ppinfra)
  const embeddingsBaseUrl =
    process.env.OPENAI_BASE_URL ||
    process.env.EMBEDDINGS_BASE_URL ||
    "https://api.ppinfra.com/v3/openai";
  const apiKey = process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY;

  const embeddings = new OpenAIEmbeddings({
    model: "text-embedding-ada-002",
    apiKey,
    configuration: {
      baseURL: embeddingsBaseUrl,
    },
  });

  const knowledgeDir = join(process.cwd(), "knowledge");
  const files = readdirSync(knowledgeDir).filter((f) => f.endsWith(".md"));

  console.log(`Found ${files.length} knowledge files: ${files.join(", ")}`);

  for (const file of files) {
    const filePath = join(knowledgeDir, file);
    const content = readFileSync(filePath, "utf-8");
    const fileHash = computeFileHash(content);

    // Check if file has changed using hash
    const existing = await pool.query(
      "SELECT id FROM documents WHERE source_file = $1 AND file_hash = $2 LIMIT 1",
      [file, fileHash]
    );

    if (existing.rows.length > 0) {
      console.log(`Skipping ${file} (unchanged)`);
      continue;
    }

    // Delete old chunks for this file
    await pool.query("DELETE FROM documents WHERE source_file = $1", [file]);

    const chunks = chunkBySection(content, file);
    console.log(`Processing ${file}: ${chunks.length} chunks`);

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const [embedding] = await embeddings.embedDocuments([chunk]);

      // Format as pgvector string
      const vectorStr = `[${embedding.join(",")}]`;

      await pool.query(
        `INSERT INTO documents (content, embedding, source_file, file_hash)
         VALUES ($1, $2::vector, $3, $4)`,
        [chunk, vectorStr, file, fileHash]
      );

      process.stdout.write(`\r  Chunk ${i + 1}/${chunks.length}`);
    }
    console.log(`\n  Done: ${file}`);
  }

  console.log("Seed completed successfully.");
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
