import {
  CopilotRuntime,
  AnthropicAdapter,
  copilotRuntimeNextJSAppRouterEndpoint,
} from "@copilotkit/runtime";
import Anthropic from "@anthropic-ai/sdk";
import { createRagGraph } from "@/agent/graph";
import { HumanMessage } from "@langchain/core/messages";
import { AIMessage } from "@langchain/core/messages";

// Create a single compiled graph instance
const ragGraph = createRagGraph();

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  baseURL: process.env.ANTHROPIC_BASE_URL || "https://api.ppinfra.com/anthropic",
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
        const result = await ragGraph.invoke({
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
