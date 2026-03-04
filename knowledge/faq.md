# OpenClaw 常见问题 (FAQ)

## 安装问题

### Q: 安装时提示 "permission denied"

**A:** 通常是 npm 全局安装权限问题。解决方法：

```bash
# 方法1: 使用 nvm（推荐）
nvm install --lts && npm install -g openclaw

# 方法2: 修改 npm 全局目录
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.bashrc
source ~/.bashrc
npm install -g openclaw
```

### Q: 提示 "node version not supported"

**A:** OpenClaw 需要 Node.js v18+。升级方法：

```bash
nvm install 20
nvm use 20
nvm alias default 20
```

### Q: 安装后 `openclaw` 命令找不到

**A:** 检查 PATH 配置：

```bash
# 查看 npm 全局安装路径
npm root -g

# 确认 openclaw 在哪里
which openclaw || npx openclaw --version

# 如果用的是 nvm，确保已 source bashrc
source ~/.bashrc
```

## 配置问题

### Q: API Key 怎么配置？

**A:** 运行向导或直接编辑配置文件：

```bash
# 方式1: 运行向导
openclaw wizard

# 方式2: 直接编辑
nano ~/.openclaw/openclaw.json
```

配置格式见 installation-guide.md。

### Q: 支持哪些 AI 模型提供商？

**A:** 支持：
- OpenAI (GPT-4, GPT-4o 等)
- Anthropic (Claude 3.5 Sonnet 等)
- 任何 OpenAI 兼容 API（自定义 baseUrl）
- Ollama（本地模型）

### Q: 如何配置 Feishu（飞书）集成？

**A:** 需要在飞书开发者平台创建应用：

1. 访问 https://open.feishu.cn/
2. 创建企业自建应用
3. 获取 App ID 和 App Secret
4. 在配置中填写：

```json
{
  "channels": {
    "feishu": {
      "enabled": true,
      "appId": "cli_xxxxx",
      "appSecret": "your-secret"
    }
  }
}
```

### Q: Telegram Bot 如何配置？

**A:**

1. 和 @BotFather 对话创建 bot
2. 获取 bot token
3. 在 openclaw 配置中添加：

```json
{
  "channels": {
    "telegram": {
      "enabled": true,
      "token": "your-bot-token"
    }
  }
}
```

## 运行问题

### Q: `openclaw gateway start` 失败怎么办？

**A:** 常见原因：

1. **端口被占用**: 默认端口 18789，检查 `lsof -i :18789`
2. **配置文件损坏**: 检查 `cat ~/.openclaw/openclaw.json` 是否是合法 JSON
3. **权限问题**: 检查 `~/.openclaw/` 目录权限

### Q: 消息发不出去 / 接收不到消息

**A:**
1. 确认 `openclaw gateway status` 显示 running
2. 检查 webhook URL 是否正确配置（针对 Telegram/Discord）
3. 查看日志：`openclaw logs` 或 `tail -f ~/.openclaw/logs/openclaw.log`

### Q: 内存占用过高

**A:**
- 检查是否开启了过多插件
- 适当调整模型的 maxTokens 配置
- 考虑使用更小的模型（如 claude-haiku 或 gpt-4o-mini）

## 更新与卸载

### Q: 如何更新 OpenClaw？

```bash
npm update -g openclaw
# 或
npm install -g openclaw@latest
```

### Q: 如何完全卸载？

```bash
npm uninstall -g openclaw
rm -rf ~/.openclaw  # 注意：这会删除所有配置！
```
