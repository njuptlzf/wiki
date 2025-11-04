## Why

AI配置测试连接功能存在严重的架构问题，导致点击"测试连接"按钮后一堆失败。已有修复尝试失败，根因是GraphQL嵌套调用链过长导致参数传递丢失。需要简化架构，正确修复测试连接功能，确保可靠的参数传递和AI API调用。

## What Changes

- 重构AI测试连接的GraphQL调用架构，从嵌套调用改为直接调用
- 简化testConnection解析器参数传递逻辑
- 优化AI服务调用，改进错误处理和响应格式
- 确保前端和后端状态一致性
- **BREAKING**: 移除AIMutation中重复的testConnection方法，统一使用顶层的testConnection

## Impact

- Affected specs: ai-integration
- Affected code: server/graph/resolvers/ai.js, server/graph/schemas/ai.graphql, client/components/admin/admin-ai.vue
- 修复测试连接功能，提高系统可靠性；简化架构降低维护复杂度