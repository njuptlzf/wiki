## Context

本变更提案旨在为WikiJS项目引入专业的AI配置管理系统。该系统专注于提供企业级的AI模型配置、测试和生命周期管理功能，是构建智能编辑辅助功能的重要基础设施。

**核心定位**：
- 本提案专注于AI配置的完整生命周期管理
- 为AI驱动的功能提供统一的配置平台
- 支持多种AI服务商的模型配置和连接测试
- 提供安全、可靠的API密钥管理方案

**明确的职责边界**：
- 本提案仅负责AI配置管理系统
- AI对话界面和智能编辑功能由integrate-agui-protocol变更提案负责
- 本提案为上层AI功能提供配置数据支撑

## Goals / Non-Goals

- **Goals**:
  - 提供企业级的AI模型配置管理界面
  - 实现多AI服务商模型的统一配置管理
  - 建立可靠的连接测试和健康检查机制
  - 实施安全的API密钥加密存储方案
  - 支持单模型启用策略和冲突避免机制

- **Non-Goals**:
  - 不涉及AI模型的性能基准测试和对比分析
  - 不包括运行时模型切换的热重载机制
  - 不处理AI响应的内容审核和过滤逻辑
  - 不涉及AI对话界面和交互组件的实现
  - 不包含智能编辑辅助功能的具体实现

## Decisions

### 1. 多模型配置架构
选择基于JSON配置文件的模型管理方案，每个模型包含：
- 唯一标识符（UUID）
- 显示名称
- API_KEY（加密存储）
- BASE_URL
- MODEL名称
- 启用状态标志
- 测试状态标志

### 2. 连接测试机制
采用同步HTTP请求进行连接测试，测试提示词固定为："你是哪家大模型，是否连接成功？"。测试响应需包含模型标识信息才能通过。

### 3. 单模型启用策略
使用数据库级别的互斥约束确保系统中始终只有一个启用的模型。当用户启用新模型时，系统自动禁用当前模型。

### 4. 安全考虑
- API密钥在数据库中加密存储
- 测试连接时不暴露完整的API密钥
- 前端仅显示密钥的校验码（前4位+后4位）

## Risks / Trade-offs

### 风险缓解
- **配置错误风险**: 通过连接测试降低用户配置错误的概率
- **安全风险**: API密钥加密存储，传输时使用HTTPS
- **性能风险**: 连接测试添加少量延迟，但提升了可靠性

### 权衡取舍
- **简单性 vs 功能丰富性**: 选择中等复杂度，既满足需求又不过度设计
- **用户体验 vs 技术复杂度**: 提供直观的配置界面，隐藏技术细节
- **开发速度 vs 代码质量**: 采用成熟的设计模式，确保代码可维护性

## Migration Plan

### 数据迁移
1. 创建新表 `ai_models` 存储模型配置
2. 迁移现有AI配置（如果存在）到新表结构
3. 添加数据库约束确保单模型启用

### 依赖关系说明
本提案的配置管理功能是integrate-agui-protocol提案的基础依赖。integrate-agui-protocol提案将在本提案的配置管理功能基础上，实现AI对话界面和智能编辑功能。

**依赖顺序**：
1. 本提案（AI配置管理）必须先于integrate-agui-protocol提案实施
2. 本提案完成后，integrate-agui-protocol提案可以使用配置的AI模型进行对话和界面操作
3. 如果本提案回滚，integrate-agui-protocol提案的功能将无法正常工作

### 功能回滚
如果出现严重问题，可以通过以下步骤回滚：
1. 禁用所有AI模型配置
2. 保留配置数据供将来重新启用
3. integrate-agui-protocol提案的功能将自动降级为不可用状态

## Open Questions

- 是否需要在模型测试失败时提供详细的错误诊断信息？
- 是否应该支持模型配置的导入/导出功能？
- 如何处理不同AI服务商的特殊配置参数？

## Implementation Notes

### 前端组件结构
```
admin/
├── ai-settings/
│   ├── model-list.vue      # 模型列表展示和配置管理
│   ├── model-form.vue      # 模型配置表单（新增/编辑）
│   ├── connection-test.vue # 连接测试组件
│   ├── model-status.vue    # 模型状态指示器
│   └── settings-nav.vue    # AI设置导航组件
```

**注意**：
- 本提案仅实现AI配置管理界面组件
- AI对话界面由integrate-agui-protocol变更提案负责
- 配置界面采用管理后台风格，与现有admin面板保持一致

### 后端API设计
- `GET /api/admin/ai/models` - 获取所有模型配置
- `POST /api/admin/ai/models` - 创建新模型配置
- `PUT /api/admin/ai/models/{id}` - 更新模型配置
- `DELETE /api/admin/ai/models/{id}` - 删除模型配置
- `POST /api/admin/ai/models/{id}/test` - 测试模型连接
- `POST /api/admin/ai/models/{id}/enable` - 启用模型（自动禁用其他模型）

### 数据库表结构
```sql
CREATE TABLE ai_models (
  id UUID PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  api_key_encrypted TEXT NOT NULL,
  base_url VARCHAR(255) NOT NULL,
  model VARCHAR(100) NOT NULL,
  is_enabled BOOLEAN DEFAULT FALSE,
  test_passed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 确保单模型启用的约束
CREATE UNIQUE INDEX idx_ai_models_enabled
ON ai_models (is_enabled)
WHERE is_enabled = true;