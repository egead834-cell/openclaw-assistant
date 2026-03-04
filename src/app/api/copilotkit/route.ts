import {
  CopilotRuntime,
  AnthropicAdapter,
  copilotRuntimeNextJSAppRouterEndpoint,
} from "@copilotkit/runtime";
import Anthropic from "@anthropic-ai/sdk";
import { createRagGraph } from "@/agent/graph";
import { HumanMessage } from "@langchain/core/messages";

// Create RAG graph (lazy init)
let ragGraph: ReturnType<typeof createRagGraph> | null = null;
function getGraph() {
  if (!ragGraph) ragGraph = createRagGraph();
  return ragGraph;
}

// Create Anthropic client with a custom fetch that strips undefined/null system
const patchedFetch: typeof globalThis.fetch = async (url, opts) => {
  if (opts?.body && typeof opts.body === "string") {
    try {
      const body = JSON.parse(opts.body);
      let modified = false;

      // ppinfra rejects requests with undefined/null system field
      if (body.system === undefined || body.system === null) {
        delete body.system;
        modified = true;
      }

      if (modified) {
        opts = { ...opts, body: JSON.stringify(body) };
      }
    } catch {}
  }
  return globalThis.fetch(url, opts);
};

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
  baseURL: process.env.ANTHROPIC_BASE_URL || "https://api.ppinfra.com/anthropic",
  fetch: patchedFetch,
});

const runtime = new CopilotRuntime({
  actions: [
    {
      name: "askOpenClawAssistant",
      description:
        "Ask the OpenClaw installation assistant a question. Use this for all OpenClaw installation, configuration, and troubleshooting questions.",
      parameters: [
        {
          name: "question",
          type: "string",
          description: "The user's question about OpenClaw installation",
          required: true,
        },
      ],
      handler: async ({ question }: { question: string }) => {
        const graph = getGraph();
        const result = await graph.invoke({
          messages: [new HumanMessage(question)],
        });
        const lastMessage = result.messages[result.messages.length - 1];
        return lastMessage.content as string;
      },
    },
  ],
});

const serviceAdapter = new AnthropicAdapter({
  anthropic,
  model: process.env.ANTHROPIC_MODEL || "pa/claude-sonnet-4-6",
});

const { handleRequest } = copilotRuntimeNextJSAppRouterEndpoint({
  runtime,
  serviceAdapter,
  endpoint: "/api/copilotkit",
});

export const POST = handleRequest;
export const GET = handleRequest;
