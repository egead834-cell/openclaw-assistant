# OpenClaw Installation Assistant - Project Context

## Tech Stack
- Next.js 14 (App Router) + TypeScript + Tailwind CSS
- CopilotKit (copilotkit/react-core, @copilotkit/react-ui, @copilotkit/runtime)
- LangGraph + LangChain Anthropic
- PostgreSQL with pgvector extension
- AI: Anthropic Claude via ppinfra endpoint

## AI Configuration
- ANTHROPIC_BASE_URL: https://api.ppinfra.com/anthropic
- MODEL: pa/claude-sonnet-4-6
- This is an Anthropic-compatible API endpoint

## Project Goal
An AI-powered chat assistant that helps users install and configure OpenClaw.
Knowledge is stored in knowledge/*.md files and indexed in PostgreSQL with vector embeddings.

## Key Directories
- knowledge/ - MD files with OpenClaw knowledge (already exists)
- src/app/ - Next.js app router pages
- src/agent/ - LangGraph RAG agent
- db/ - Database schema and scripts
- scripts/ - Utility scripts

## Better Ralph Workflow
Follow the prd.json strictly. Each story has acceptanceCriteria that must all be met.
After completing a story: git commit, mark passes=true in prd.json, append to progress.txt.
