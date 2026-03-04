import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { ChatAnthropic } from "@langchain/anthropic";
import { OpenAIEmbeddings } from "@langchain/openai";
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

// Initialize embeddings (OpenAI-compatible via ppinfra or standard OpenAI)
function getEmbeddings() {
  const baseURL =
    process.env.OPENAI_BASE_URL ||
    process.env.EMBEDDINGS_BASE_URL ||
    "https://api.ppinfra.com/v3/openai";
  const apiKey = process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY;

  return new OpenAIEmbeddings({
    model: "text-embedding-ada-002",
    apiKey,
    configuration: { baseURL },
  });
}

// Initialize LLM
function getLLM() {
  return new ChatAnthropic({
    model: process.env.ANTHROPIC_MODEL || "pa/claude-sonnet-4-6",
    anthropicApiKey: process.env.ANTHROPIC_API_KEY,
    clientOptions: {
      baseURL: process.env.ANTHROPIC_BASE_URL || "https://api.ppinfra.com/anthropic",
    },
    streaming: true,
  });
}

// Retrieve node: vector similarity search
async function retrieve(state: GraphStateType): Promise<Partial<GraphStateType>> {
  const lastMessage = state.messages[state.messages.length - 1];
  const query = lastMessage.content as string;

  const embeddings = getEmbeddings();
  const [queryEmbedding] = await embeddings.embedDocuments([query]);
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
      .map((d, i) => `[来源: ${d.source_file}]\n${d.content}`)
      .join("\n\n---\n\n");

    const sources = [...new Set(docs.map((d) => d.source_file))];

    return { context, sources };
  } finally {
    await pool.end();
  }
}

// Generate node: use LLM to generate answer with context
async function generate(state: GraphStateType): Promise<Partial<GraphStateType>> {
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
