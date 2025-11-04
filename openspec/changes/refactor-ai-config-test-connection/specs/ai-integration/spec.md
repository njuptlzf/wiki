## MODIFIED Requirements

### Requirement: AI连接测试功能
系统SHALL提供连接测试功能，确保AI模型配置正确且可正常访问。测试连接调用SHALL使用简化架构，避免嵌套GraphQL调用导致的参数传递问题。

#### Scenario: 执行连接测试
- **WHEN** 管理员点击模型的测试连接按钮
- **THEN** 系统直接调用顶层testConnection突变并正确传递参数
- **THEN** 系统发送测试提示词并显示响应，不出现参数为空错误

#### Scenario: 测试结果验证
- **WHEN** 收到AI模型响应时
- **THEN** 系统验证响应格式并更新连接状态
- **THEN** 前后端状态保持一致，不出现成功/失败不匹配情况