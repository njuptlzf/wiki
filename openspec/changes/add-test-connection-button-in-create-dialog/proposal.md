## Why

为了改善用户体验，在创建新AI模型时，用户可以立即测试连接而不需保存模型。这允许用户在提交配置前验证连接的有效性。

## What Changes

- 在新建模型对话框中添加“测试连接”按钮。
- 按钮在表单验证后可用。
- 测试使用现有后端逻辑，但需要添加新的GraphQL mutation `testConnection` 来支持不依赖ID的测试。
- 修改前端admin-ai.vue，添加按钮和测试逻辑。
- 显示测试结果在对话框中。

## Impact

- Affected specs: ai-integration (修改现有要求)
- Affected code: server/graph/resolvers/ai.js, client/components/admin/admin-ai.vue