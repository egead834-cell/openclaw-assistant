# OpenClaw 安装助手

基于 CopilotKit + LangGraph + PostgreSQL 的 OpenClaw 安装指导 AI 助手。

## 功能特性

- 🤖 AI 驱动的对话界面，支持中文问答
- 📚 从 MD 知识库文件检索精准答案（RAG）
- 🔍 PostgreSQL + pgvector 向量搜索
- 📱 响应式界面，支持移动端

## 快速部署（Docker，3 条命令）

```bash
# 1. 复制环境变量配置
cp .env.example .env
# 编辑 .env，填写 ANTHROPIC_API_KEY

# 2. 构建并启动服务
docker-compose up -d --build

# 3. 访问服务
open http://localhost:3000
```

## 本地开发

### 前置要求

- Node.js 20+
- PostgreSQL 16（含 pgvector 扩展）

### 安装步骤

```bash
# 安装依赖
npm install --legacy-peer-deps

# 配置环境变量
cp .env.example .env.local
# 编辑 .env.local，填写必要的配置

# 运行数据库迁移
npm run db:migrate

# 导入知识库
npm run db:seed

# 启动开发服务器
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)

## 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `ANTHROPIC_API_KEY` | Anthropic API 密钥 | 必填 |
| `ANTHROPIC_BASE_URL` | API 基础 URL | `https://api.ppinfra.com/anthropic` |
| `ANTHROPIC_MODEL` | 使用的模型 | `pa/claude-sonnet-4-6` |
| `DATABASE_URL` | PostgreSQL 连接字符串 | 必填 |
| `OPENAI_API_KEY` | 用于 embeddings 的 API 密钥 | 同 `ANTHROPIC_API_KEY` |
| `OPENAI_BASE_URL` | OpenAI 兼容 API URL | `https://api.ppinfra.com/v3/openai` |

## 常用命令

```bash
npm run dev          # 本地开发服务器
npm run build        # 生产构建
npm run db:migrate   # 运行数据库迁移
npm run db:seed      # 导入知识库到数据库
npm run test:agent   # 测试 Agent 问答
```

## 项目结构

```
├── knowledge/          # OpenClaw 知识库 MD 文件
├── db/
│   ├── schema.sql      # 数据库 Schema
│   ├── migrate.ts      # 迁移脚本
│   └── seed.ts         # 知识库入库脚本
├── src/
│   ├── agent/
│   │   └── graph.ts    # LangGraph RAG Agent
│   └── app/
│       ├── page.tsx    # 聊天界面
│       ├── layout.tsx  # CopilotKit Provider
│       └── api/copilotkit/
│           └── route.ts  # CopilotKit 后端 API
├── scripts/
│   ├── entrypoint.sh   # Docker 启动脚本
│   └── test-agent.ts   # Agent 测试脚本
├── Dockerfile          # 多阶段 Docker 构建
└── docker-compose.yml  # Docker Compose 配置
```

## 技术栈

- **前端**: Next.js 16 (App Router) + TypeScript + Tailwind CSS
- **AI 框架**: CopilotKit + LangGraph + LangChain Anthropic
- **数据库**: PostgreSQL 16 + pgvector
- **AI 模型**: Anthropic Claude（via ppinfra 端点）
