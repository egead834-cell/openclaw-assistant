import { Pool } from "pg";
import { readFileSync, readdirSync } from "fs";
import { createHash } from "crypto";
import { join } from "path";

const CHUNK_SIZE = 800;
// 使用简单的 TF-IDF 风格伪向量（384维），完全离线，无需外部 API 或模型下载
const VECTOR_DIM = 384;

function chunkBySection(content: string): string[] {
  const sections = content.split(/\n(?=#{1,6}\s)/);
  const chunks: string[] = [];

  for (const section of sections) {
    const trimmed = section.trim();
    if (!trimmed) continue;

    if (trimmed.length <= CHUNK_SIZE) {
      chunks.push(trimmed);
    } else {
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

/**
 * 基于字符 n-gram 的轻量 embedding（完全离线）
 * 使用 2-gram 和 3-gram 哈希映射到 384 维向量，支持中英文
 */
function textToVector(text: string): number[] {
  const vec = new Float32Array(VECTOR_DIM).fill(0);
  const normalized = text.toLowerCase().replace(/\s+/g, " ").trim();

  // 2-gram
  for (let i = 0; i < normalized.length - 1; i++) {
    const gram = normalized.slice(i, i + 2);
    const hash = simpleHash(gram) % VECTOR_DIM;
    vec[Math.abs(hash)] += 1;
  }

  // 3-gram
  for (let i = 0; i < normalized.length - 2; i++) {
    const gram = normalized.slice(i, i + 3);
    const hash = simpleHash(gram) % VECTOR_DIM;
    vec[Math.abs(hash)] += 0.5;
  }

  // 词级别（空格分词）
  const words = normalized.split(/\s+/);
  for (const word of words) {
    if (word.length < 2) continue;
    const hash = simpleHash(word) % VECTOR_DIM;
    vec[Math.abs(hash)] += 2;
  }

  // L2 归一化
  let norm = 0;
  for (let i = 0; i < VECTOR_DIM; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  const result: number[] = [];
  for (let i = 0; i < VECTOR_DIM; i++) result.push(vec[i] / norm);

  return result;
}

function simpleHash(str: string): number {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h) ^ str.charCodeAt(i);
    h = h & 0x7fffffff; // 保持正数
  }
  return h;
}

async function seed() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is required");
  }

  const pool = new Pool({ connectionString: databaseUrl });

  const knowledgeDir = join(process.cwd(), "knowledge");
  const files = readdirSync(knowledgeDir).filter((f) => f.endsWith(".md"));

  console.log(`Found ${files.length} knowledge files: ${files.join(", ")}`);
  console.log("Using offline n-gram embedding (384 dims, no external API)");

  for (const file of files) {
    const filePath = join(knowledgeDir, file);
    const content = readFileSync(filePath, "utf-8");
    const fileHash = computeFileHash(content);

    const existing = await pool.query(
      "SELECT id FROM documents WHERE source_file = $1 AND file_hash = $2 LIMIT 1",
      [file, fileHash]
    );

    if (existing.rows.length > 0) {
      console.log(`Skipping ${file} (unchanged)`);
      continue;
    }

    await pool.query("DELETE FROM documents WHERE source_file = $1", [file]);

    const chunks = chunkBySection(content);
    console.log(`Processing ${file}: ${chunks.length} chunks`);

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const embedding = textToVector(chunk);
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
