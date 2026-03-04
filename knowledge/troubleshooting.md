# OpenClaw 故障排除

## 日志与诊断

### 查看日志

```bash
# 实时查看日志
openclaw logs --follow

# 查看最近 100 行
openclaw logs --tail 100

# 或直接查看日志文件
tail -f ~/.openclaw/logs/openclaw.log
```

### 运行诊断

```bash
openclaw doctor
```

该命令会检查：
- Node.js 版本兼容性
- 配置文件有效性  
- 网络连通性
- 插件状态

## 网络问题

### AI API 连接超时

**症状**: 发送消息后无响应或超时

**排查步骤**:

```bash
# 测试 API 连通性（以 Anthropic 为例）
curl -v https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{"model":"claude-3-haiku-20240307","max_tokens":10,"messages":[{"role":"user","content":"hi"}]}'
```

**常见解决方案**:
- 检查 API Key 是否有效
- 如果在中国大陆，可能需要代理
- 使用 ppinfra 等国内 API 中转服务

### 使用代理

在 OpenClaw 配置中设置代理：

```bash
# 在终端设置环境变量
export HTTPS_PROXY=http://127.0.0.1:7890
export HTTP_PROXY=http://127.0.0.1:7890

# 然后启动 openclaw
openclaw start
```

或在系统级别配置代理。

### Webhook 无法接收消息（Telegram/Discord）

**排查**:

1. **确认公网可达**: OpenClaw 需要公网 IP 或内网穿透
   ```bash
   # 使用 ngrok 做内网穿透（临时测试）
   ngrok http 18789
   ```

2. **检查 webhook 注册状态**:
   ```bash
   # Telegram
   curl "https://api.telegram.org/bot<TOKEN>/getWebhookInfo"
   ```

3. **使用轮询模式**（如果无法配置 webhook）:
   在配置中切换到 polling 模式。

## 数据库/存储问题

### 配置文件损坏

```bash
# 查看备份
ls ~/.openclaw/*.bak

# 从备份恢复
cp ~/.openclaw/openclaw.json.bak ~/.openclaw/openclaw.json

# 重置为默认配置（会丢失所有设置！）
rm ~/.openclaw/openclaw.json
openclaw wizard
```

### 会话数据问题

OpenClaw 会话数据存储在 `~/.openclaw/memory/`。如果遇到问题：

```bash
# 清理会话缓存
rm -rf ~/.openclaw/memory/*.tmp

# 完全清理（慎用）
rm -rf ~/.openclaw/memory/
```

## 插件问题

### 插件安装失败

```bash
# 检查插件状态
openclaw plugins list

# 重新安装插件
openclaw plugins install <plugin-name>

# 禁用有问题的插件
# 在 openclaw.json 中设置
{
  "plugins": {
    "entries": {
      "<plugin-name>": {
        "enabled": false
      }
    }
  }
}
```

### Feishu 插件问题

**症状**: 飞书消息无法收发

**检查**:
1. App ID 和 App Secret 是否正确
2. 飞书应用是否已发布并添加到工作区
3. 机器人是否有足够权限（消息读写权限）
4. 事件订阅 URL 是否配置为 OpenClaw 的 webhook 地址

**飞书应用必须开启的权限**:
- `im:message` - 接收消息
- `im:message:send_as_bot` - 发送消息
- `im:chat` - 获取群信息

## 性能优化

### 响应速度慢

1. **选择更快的模型**: 用 claude-haiku 替代 claude-opus
2. **减少 context window**: 调低 maxTokens
3. **检查网络延迟**: 使用更近的 API 端点

### 高内存占用

```bash
# 查看进程内存
ps aux | grep openclaw

# 重启 gateway
openclaw gateway restart
```

## 获取帮助

- **GitHub Issues**: https://github.com/openclaw/openclaw/issues
- **Discord 社区**: https://discord.com/invite/clawd
- **文档**: https://docs.openclaw.ai
- **运行诊断**: `openclaw doctor` 并分享输出
