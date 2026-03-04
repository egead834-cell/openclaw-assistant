import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { ChatAnthropic } from "@langchain/anthropic";
import { Pool } from "pg";
import {
  HumanMessage,
  AIMessage,
  SystemMessage,
  BaseMessage,
} from "@langchain/core/messages";

// State definition for the RAG graph
const GraphState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (x, y) => x.concat(y),
    default: () => [],
  }),
  context: Annotation<string>({
    reducer: (_, y) => y,
    default: () => "",
  }),
  sources: Annotation<string[]>({
    reducer: (_, y) => y,
    default: () => [],
  }),
});

type GraphStateType = typeof GraphState.State;

const VECTOR_DIM = 384;

/**
 * 基于 n-gram 的离线 embedding（与 seed.ts 完全一致）
 * 无需外部 API 或模型下载
 */
function simpleHash(str: string): number {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h) ^ str.charCodeAt(i);
    h = h & 0x7fffffff;
  }
  return h;
}

function textToVector(text: string): number[] {
  const vec = new Float32Array(VECTOR_DIM).fill(0);
  const normalized = text.toLowerCase().replace(/\s+/g, " ").trim();

  for (let i = 0; i < normalized.length - 1; i++) {
    const gram = normalized.slice(i, i + 2);
    const hash = simpleHash(gram) % VECTOR_DIM;
    vec[Math.abs(hash)] += 1;
  }

  for (let i = 0; i < normalized.length - 2; i++) {
    const gram = normalized.slice(i, i + 3);
    const hash = simpleHash(gram) % VECTOR_DIM;
    vec[Math.abs(hash)] += 0.5;
  }

  const words = normalized.split(/\s+/);
  for (const word of words) {
    if (word.length < 2) continue;
    const hash = simpleHash(word) % VECTOR_DIM;
    vec[Math.abs(hash)] += 2;
  }

  let norm = 0;
  for (let i = 0; i < VECTOR_DIM; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  const result: number[] = [];
  for (let i = 0; i < VECTOR_DIM; i++) result.push(vec[i] / norm);

  return result;
}

// Initialize LLM
function getLLM() {
  return new ChatAnthropic({
    model: process.env.ANTHROPIC_MODEL || "pa/claude-sonnet-4-6",
    anthropicApiKey: process.env.ANTHROPIC_API_KEY,
    clientOptions: {
      baseURL:
        process.env.ANTHROPIC_BASE_URL || "https://api.ppinfra.com/anthropic",
    },
    streaming: true,
  });
}

// Retrieve node: vector similarity search using offline n-gram embeddings
async function retrieve(
  state: GraphStateType
): Promise<Partial<GraphStateType>> {
  const lastMessage = state.messages[state.messages.length - 1];
  const query = lastMessage.content as string;

  const queryEmbedding = textToVector(query);
  const vectorStr = `[${queryEmbedding.join(",")}]`;

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    const result = await pool.query(
      `SELECT content, source_file,
              1 - (embedding <=> $1::vector) AS similarity
       FROM documents
       ORDER BY embedding <=> $1::vector
       LIMIT 5`,
      [vectorStr]
    );

    const docs = result.rows;
    const context = docs
      .map((d) => `[来源: ${d.source_file}]\n${d.content}`)
      .join("\n\n---\n\n");

    const sources = [...new Set(docs.map((d) => d.source_file))];

    return { context, sources };
  } finally {
    await pool.end();
  }
}

// Generate node: use LLM to generate answer with context
async function generate(
  state: GraphStateType
): Promise<Partial<GraphStateType>> {
  const llm = getLLM();

  const systemPrompt = `你是 OpenClaw 安装助手，专门帮助用户安装和配置 OpenClaw。
请根据以下知识库内容回答用户的问题。如果知识库中没有相关信息，请如实告知。
回答请使用中文，并在回答末尾列出参考来源文件。

知识库内容：
${state.context}`;

  const historyMessages = state.messages.slice(0, -1);
  const lastMessage = state.messages[state.messages.length - 1];

  const messages = [
    new SystemMessage(systemPrompt),
    ...historyMessages,
    lastMessage,
  ];

  const response = await llm.invoke(messages);

  const sourcesText =
    state.sources.length > 0
      ? `\n\n📚 **参考来源**: ${state.sources.join(", ")}`
      : "";

  const finalContent = (response.content as string) + sourcesText;

  return {
    messages: [new AIMessage(finalContent)],
  };
}

// Build the compiled RAG graph
export function createRagGraph() {
  const graph = new StateGraph(GraphState)
    .addNode("retrieve", retrieve)
    .addNode("generate", generate)
    .addEdge(START, "retrieve")
    .addEdge("retrieve", "generate")
    .addEdge("generate", END);

  return graph.compile();
}

export { GraphState };
