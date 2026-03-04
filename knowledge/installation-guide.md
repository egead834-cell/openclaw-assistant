# OpenClaw 安装指南

## 系统要求

- **操作系统**: macOS 12+, Ubuntu 20.04+, Windows 11 (WSL2)
- **Node.js**: v18.0.0 或更高版本（推荐 v20 LTS）
- **内存**: 最低 4GB RAM，推荐 8GB+
- **磁盘**: 至少 2GB 可用空间

## 安装步骤

### 1. 安装 Node.js

如果尚未安装 Node.js，推荐使用 nvm：

```bash
# 安装 nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# 重新加载 shell
source ~/.bashrc

# 安装 Node.js LTS
nvm install --lts
nvm use --lts
```

### 2. 安装 OpenClaw

```bash
npm install -g openclaw
```

### 3. 验证安装

```bash
openclaw --version
openclaw status
```

### 4. 初始化配置

首次运行 OpenClaw 时，运行向导进行配置：

```bash
openclaw wizard
```

向导会引导你配置：
- AI 模型提供商（OpenAI、Anthropic、自定义等）
- API 密钥
- 消息渠道（Feishu、Telegram、Discord 等）

## 配置文件

OpenClaw 的配置存储在 `~/.openclaw/openclaw.json`。

### 配置 AI 模型

```json
{
  "models": {
    "providers": {
      "anthropic": {
        "apiKey": "your-api-key",
        "models": [
          {
            "id": "claude-3-5-sonnet-20241022"
          }
        ]
      }
    }
  }
}
```

### 使用自定义 API 端点（如 ppinfra）

```json
{
  "models": {
    "providers": {
      "custom-provider": {
        "baseUrl": "https://api.ppinfra.com/anthropic",
        "apiKey": "your-api-key",
        "api": "anthropic-messages",
        "models": [
          {
            "id": "pa/claude-sonnet-4-6"
          }
        ]
      }
    }
  }
}
```

## 启动 OpenClaw

```bash
# 前台运行（开发模式）
openclaw start

# 作为守护进程运行
openclaw gateway start

# 查看状态
openclaw gateway status
```

## 常见安装场景

### WSL2 环境安装

在 Windows 的 WSL2 中安装 OpenClaw：

1. 确保 WSL2 已安装并更新
2. 在 WSL2 的 Ubuntu 中按照标准 Linux 步骤安装
3. 注意：WSL2 中不需要额外配置，网络访问通常正常

### Docker 环境安装

```bash
# 拉取镜像（如有官方镜像）
docker pull openclaw/openclaw:latest

# 或者从 Dockerfile 构建
git clone https://github.com/openclaw/openclaw.git
cd openclaw
docker build -t openclaw .
docker run -d -p 18789:18789 openclaw
```
