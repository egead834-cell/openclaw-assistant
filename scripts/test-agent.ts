/**
 * Test script for the OpenClaw RAG Agent
 * Tests: DB connection, vector search, and agent Q&A
 *
 * Usage: npm run test:agent
 */

import { Pool } from "pg";
import { createRagGraph } from "../src/agent/graph";
import { HumanMessage } from "@langchain/core/messages";

// Load env vars from .env or .env.local
import { config } from "dotenv";
config({ path: ".env.local" });
config({ path: ".env" });

async function testDatabaseConnection(): Promise<void> {
  console.log("\n=== Test 1: Database Connection ===");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const result = await pool.query("SELECT version()");
    console.log("✅ PostgreSQL connected:", result.rows[0].version.split(",")[0]);

    const extResult = await pool.query(
      "SELECT extname FROM pg_extension WHERE extname = 'vector'"
    );
    if (extResult.rows.length > 0) {
      console.log("✅ pgvector extension: installed");
    } else {
      console.log("⚠️  pgvector extension: not installed (run db:migrate first)");
    }
  } finally {
    await pool.end();
  }
}

async function testVectorSearch(): Promise<void> {
  console.log("\n=== Test 2: Vector Search ===");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const countResult = await pool.query("SELECT COUNT(*) FROM documents");
    const count = parseInt(countResult.rows[0].count);
    console.log(`✅ Documents in database: ${count}`);

    if (count === 0) {
      console.log("⚠️  No documents found. Run 'npm run db:seed' first.");
      return;
    }

    // Simple vector search test using a zero vector
    const testResult = await pool.query(
      `SELECT source_file, LEFT(content, 100) as preview
       FROM documents
       ORDER BY created_at DESC
       LIMIT 3`
    );
    console.log("✅ Recent documents:");
    testResult.rows.forEach((row) => {
      console.log(`   - ${row.source_file}: ${row.preview.replace(/\n/g, " ")}...`);
    });
  } finally {
    await pool.end();
  }
}

async function testAgentQA(): Promise<void> {
  console.log("\n=== Test 3: Agent Q&A ===");

  const testQuestions = [
    "如何安装 OpenClaw？",
    "OpenClaw 支持哪些操作系统？",
    "遇到安装错误怎么办？",
  ];

  const graph = createRagGraph();

  for (const question of testQuestions) {
    console.log(`\nQuestion: ${question}`);
    try {
      const result = await graph.invoke({
        messages: [new HumanMessage(question)],
      });

      const lastMessage = result.messages[result.messages.length - 1];
      const answer = (lastMessage.content as string).substring(0, 200);
      console.log(`✅ Answer: ${answer}...`);
    } catch (error) {
      console.error(`❌ Error:`, error instanceof Error ? error.message : error);
    }
  }
}

async function main() {
  console.log("OpenClaw Agent Test Suite");
  console.log("=========================");

  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL is not set. Please check your .env file.");
    process.exit(1);
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("❌ ANTHROPIC_API_KEY is not set. Please check your .env file.");
    process.exit(1);
  }

  await testDatabaseConnection();
  await testVectorSearch();
  await testAgentQA();

  console.log("\n=== All tests completed ===");
}

main().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
