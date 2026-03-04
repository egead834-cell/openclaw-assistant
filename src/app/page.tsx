"use client";

import { CopilotChat } from "@copilotkit/react-ui";
import "@copilotkit/react-ui/styles.css";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900">
            🦞 OpenClaw 安装助手
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            AI 驱动的 OpenClaw 安装与配置指导
          </p>
        </div>
      </header>

      <main className="flex-1 flex flex-col max-w-4xl w-full mx-auto px-4 py-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex-1 flex flex-col min-h-[600px]">
          <CopilotChat
            labels={{
              title: "OpenClaw 安装助手",
              initial:
                "👋 你好！我是 OpenClaw 安装助手。\n\n我可以帮助你：\n- 📦 **安装 OpenClaw**：逐步引导你完成安装\n- ⚙️ **配置 AI 模型**：设置 API 密钥和模型参数\n- 🔧 **排查问题**：解决常见安装和运行错误\n- 📖 **了解功能**：介绍 OpenClaw 的各项功能\n\n请告诉我你需要什么帮助？",
            }}
            instructions="你是 OpenClaw 安装助手，专门帮助用户安装和配置 OpenClaw。对于所有关于 OpenClaw 安装、配置和故障排除的问题，请使用 askOpenClawAssistant action 来获取准确的知识库答案。始终用中文回答。"
            className="flex-1"
          />
        </div>
      </main>
    </div>
  );
}
