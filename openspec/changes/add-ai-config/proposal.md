## Why

WikiJS项目需要引入AI能力来增强用户的文档编辑体验。目前项目缺乏智能化的内容生成和辅助编辑功能，引入基础AI配置管理系统将为后续的AI对话功能奠定基础，提供多模型管理和连接测试能力。

## What Changes

- 集成多模型AI服务配置系统
- 实现多模型管理（支持多个API_KEY、BASE_URL、MODEL配置）
- 添加AI连接测试功能，测试提示词："你是哪家大模型，是否连接成功？"
- 实现单模型启用机制（每次只能启用一个模型，需测试通过）
- 添加AI配置管理界面（新增、保存、修改、测试功能）
- **注意：AI对话侧边栏界面组件由integrate-agui-protocol变更提案负责实现**

## Impact

- Affected specs: ai-integration, admin-settings
- Affected code: client/components/admin/, server API endpoints, database schema
- 新增AI配置管理界面和后端API，不影响现有功能；为后续对话功能提供配置基础