# Wiki.js AI配置功能使用指南

## 📖 功能简介

Wiki.js AI配置功能为Wiki.js提供了完整的AI集成能力，支持多种主流AI提供商的配置、管理和测试。通过友好的管理界面，管理员可以轻松配置AI服务，使Wiki.js具备AI增强功能。

## 🎯 主要功能

### ✅ 已实现功能
- 🔧 **多提供商支持**: OpenAI、Anthropic Claude、Google Gemini、Azure OpenAI、自定义API
- 🔑 **安全配置**: API密钥安全管理，支持密码隐藏显示
- 🧪 **连接测试**: 完整的连接和模型测试功能
- 💾 **配置持久化**: 配置自动保存，支持页面刷新保持
- 🎛️ **功能开关**: AI功能启用/禁用控制
- 📱 **响应式界面**: 支持移动端和桌面端访问

## 🚀 快速开始

### 1. 访问AI配置页面

1. 登录Wiki.js管理后台
2. 在左侧菜单中找到 **"AI 配置"** 选项
3. 点击进入AI配置页面

页面地址：`http://your-wiki.com/a/ai`

### 2. 配置AI提供商

#### OpenAI配置示例
```yaml
AI提供商: OpenAI
API密钥: sk-your-openai-api-key-here
模型: gpt-4
Base URL: https://api.openai.com/v1 (默认)
```

#### 自定义API配置示例
```yaml
AI提供商: 自定义
API密钥: your-custom-api-key
模型: deepseek-ai/DeepSeek-V3.2-Exp
Base URL: https://api-inference.modelscope.cn/v1/
```

### 3. 测试连接

1. 填写完配置信息后，点击 **"测试连接"** 按钮
2. 系统将执行以下测试：
   - API密钥验证
   - 网络连接测试
   - 模型调用测试
3. 查看测试结果：
   - ✅ **测试成功**: 显示响应时间和模型信息
   - ❌ **测试失败**: 显示具体错误信息

### 4. 启用AI功能

1. 测试通过后，**"启用AI功能"** 开关变为可用
2. 开启开关启用AI功能
3. 点击 **"保存设置"** 按钮
4. 页面刷新验证配置是否正确保存

## 📋 配置参数详解

### AI提供商选项

| 提供商 | Base URL | 支持模型 | 说明 |
|--------|----------|----------|------|
| OpenAI | https://api.openai.com/v1 | GPT-3.5, GPT-4 | OpenAI官方API |
| Anthropic Claude | https://api.anthropic.com/v1 | Claude系列 | Anthropic Claude |
| Google Gemini | https://generativelanguage.googleapis.com/v1 | Gemini系列 | Google Gemini |
| Azure OpenAI | 自定义 | GPT系列 | Azure OpenAI服务 |
| 自定义 | 自定义 | 任意 | 兼容OpenAI格式的API |

### 配置参数

| 参数 | 类型 | 必需 | 说明 |
|------|------|------|------|
| aiProvider | string | 是 | AI提供商标识符 |
| aiApiKey | string | 是 | API密钥（加密存储） |
| aiModel | string | 是 | AI模型名称 |
| aiBaseURL | string | 否 | API基础URL，自定义提供商必需 |
| aiEnabled | boolean | 否 | AI功能启用状态 |

## 🧪 测试功能详解

### 测试类型

#### 基本连接测试
- 验证API密钥有效性
- 检查网络连接
- 获取可用模型列表

#### 完整测试
- 基本连接测试
- 实际模型调用测试
- 验证模型响应

### 测试结果说明

```json
{
  "success": true,
  "message": "连接和模型测试均成功！",
  "responseTime": 1688,
  "requestContent": "你是什么大模型？是否连接成功？请简短回答",
  "responseContent": "我是DeepSeek，由深度求索公司创造的AI助手。我目前运行正常，可以为您提供帮助！😊",
  "modelInfo": "使用模型: deepseek-ai/DeepSeek-V3.2-Exp，可用模型数量: 66"
}
```

### 常见测试错误

| 错误信息 | 可能原因 | 解决方案 |
|----------|----------|----------|
| API密钥无效 | 密钥错误或过期 | 检查并更新API密钥 |
| 无法连接到AI服务 | 网络问题或服务不可用 | 检查网络连接和服务状态 |
| 无法解析主机名 | Base URL错误 | 确认Base URL格式正确 |
| 请求频率过高 | API限流 | 稍后重试或联系服务商 |
| 模型调用失败 | 模型不存在或权限不足 | 检查模型名称和权限 |

## 🔧 高级配置

### 自定义API集成

如果您使用的AI服务兼容OpenAI API格式，可以选择"自定义"提供商：

1. 设置正确的Base URL
2. 确保API密钥格式匹配
3. 配置正确的模型名称
4. 测试连接验证配置

### 环境变量配置

对于生产环境，建议使用环境变量：

```bash
# .env文件
WIKI_AI_PROVIDER=custom
WIKI_AI_API_KEY=your-secure-api-key
WIKI_AI_MODEL=deepseek-ai/DeepSeek-V3.2-Exp
WIKI_AI_BASE_URL=https://api-inference.modelscope.cn/v1/
WIKI_AI_ENABLED=true
```

## 🔒 安全注意事项

### API密钥安全
- 🔐 **加密存储**: 密钥在数据库中加密保存
- 🚫 **不记录日志**: 密钥不会出现在日志文件中
- 👁️ **隐藏显示**: 前端以密码形式显示
- 🔄 **定期更新**: 建议定期轮换API密钥

### 访问控制
- 👑 **管理员权限**: 仅管理员可访问AI配置
- 🔒 **会话验证**: 必须登录后才能配置
- 📝 **操作日志**: 记录配置变更操作

### 网络安全
- 🌐 **HTTPS**: 推荐使用HTTPS传输
- 🛡️ **防火墙**: 限制外部API访问
- 📊 **监控**: 监控API调用频率和错误率

## 📊 监控和维护

### 健康检查

系统提供AI连接状态监控：

```bash
# 检查AI配置状态
curl http://localhost:3000/graphql -d '{"query":"{ site { config { aiEnabled aiProvider } } }"}'
```

### 日志监控

关键日志位置：
- `/logs/master.log`: 主服务日志
- `/logs/worker.log`: 工作进程日志

### 性能监控

关注指标：
- 🔄 **响应时间**: 连接测试响应时间
- 📈 **成功率**: API调用成功率
- 🚨 **错误率**: 连接失败率

## 🐛 故障排除

### 配置不生效
1. 检查页面是否正确保存
2. 刷新页面验证配置
3. 查看浏览器控制台错误

### 测试连接失败
1. 验证API密钥是否正确
2. 检查Base URL格式
3. 确认网络连接正常
4. 查看详细错误信息

### 页面显示异常
1. 清除浏览器缓存
2. 检查JavaScript控制台
3. 验证Vue组件加载正常

## 📚 相关文档

- [Wiki.js官方文档](https://docs.requarks.io/)
- [OpenAI API文档](https://platform.openai.com/docs)
- [Vue.js文档](https://vuejs.org/)
- [GraphQL文档](https://graphql.org/)

## 🤝 技术支持

如果您在使用过程中遇到问题：

1. 📖 **查阅文档**: 参考本文档和相关API文档
2. 🔍 **检查日志**: 查看系统日志获取详细信息
3. 🐛 **提交问题**: 在GitHub上提交issue
4. 💬 **社区支持**: 加入Wiki.js社区获取帮助

## 📈 功能扩展计划

### 短期计划 (v2.0)
- [ ] 支持更多AI提供商 (Claude, Gemini原生集成)
- [ ] 高级配置选项 (温度、最大token等)
- [ ] 批量配置测试
- [ ] 配置导入导出

### 长期计划 (v3.0)
- [ ] AI功能集成到Wiki编辑器
- [ ] 智能内容生成
- [ ] 自动摘要功能
- [ ] 多语言支持

---

**最后更新**: 2025-11-22
**版本**: v1.0
**维护者**: AI Assistant