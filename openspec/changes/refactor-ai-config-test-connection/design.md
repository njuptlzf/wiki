## Context

AI配置测试连接功能存在严重的架构缺陷。GraphQL嵌套调用链(ai -> testConnection)导致参数传递丢失，多次调试尝试均失败。当前代码中存在重复的testConnection方法，增加了复杂性和错误概率。

## Goals / Non-Goals

### Goals
- 修复测试连接参数传递问题
- 简化GraphQL调用架构
- 确保前端后端状态一致性
- 提供可靠的连接测试功能

### Non-Goals
- 不修改现有数据库模型
- 不影响其他AI配置管理功能
- 不改变前端UI交互模式

## Decisions

### 架构简化
**Decision**: 移除AIMutation中的testConnection方法，统一使用顶层Mutation的testConnection
- **Alternatives considered**: 保留嵌套调用但修复参数传递（过于复杂且易出错）
- **Rationale**: 直接调用减少了错误点，符合GraphQL最佳实践

### 参数传递优化
**Decision**: 使用标准GraphQL参数传递模式，避免obj/args混用
- **Alternatives considered**: 通过context或其他方式传递参数
- **Rationale**: 标准模式更可靠，易于调试和维护

### 错误处理统一
**Decision**: 统一错误处理格式，确保前后端状态同步
- **Alternatives considered**: 自定义错误格式
- **Rationale**: 与现有系统错误处理保持一致

## Risks / Trade-offs

### 风险: 破坏现有功能
- **Mitigation**: 仔细保留其他AIMutation方法，重点测试相关功能

### 风险: 后端兼容性
- **Mitigation**: 保持GraphQL schema向后兼容，逐步迁移

## Migration Plan

1. **Phase 1**: 移除AIMutation中重复的testConnection方法
2. **Phase 2**: 更新前端调用使用顶层testConnection
3. **Phase 3**: 全面测试连接功能和错误处理
4. **Phase 4**: 清理冗余代码和日志

## Open Questions

- 是否需要保留AIMutation中的其他testConnection方法作为历史API？
- 测试连接的超时时间是否需要可配置？