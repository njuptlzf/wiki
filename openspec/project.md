# Project Context

## Purpose
Wiki.js 是一个现代化、轻量级且功能强大的 wiki 应用程序，构建在 NodeJS、Git 和 Markdown 之上。它提供了一个强大而优雅的解决方案，用于创建、管理和共享文档和知识库，适用于个人、团队和企业级知识管理需求。

## Tech Stack

### 后端技术
- **Node.js** - 运行时环境 (>= 10.12)
- **Express.js** - Web 应用框架
- **GraphQL** - API 查询语言和运行时
- **Apollo Server** - GraphQL 服务器
- **Knex.js** - SQL 查询构建器
- **Objection.js** - ORM
- **Passport.js** - 认证中间件
- **多种数据库支持**: PostgreSQL、MySQL、MariaDB、MS SQL Server、SQLite、MongoDB

### 前端技术
- **Vue.js 2.x** - 前端框架
- **Vuetify** - Material Design 组件框架
- **Vue Router** - 路由管理
- **Vuex** - 状态管理
- **Vue Apollo** - GraphQL 客户端
- **SCSS** - CSS 预处理器
- **Webpack** - 模块打包器

### 内容处理
- **Markdown** - 主要内容格式
- **Pug** - 模板引擎
- **多种编辑器支持**: Markdown、HTML、AsciiDoc、Wikitext 等

## Project Conventions

### 代码风格
- 使用 JavaScript Standard Style 进行代码格式化
- ESLint 配置用于代码质量检查
- Pug-lint 用于模板文件检查
- 代码风格配置参考 `package.json` 中的 eslint-config-requarks 和 eslint-config-standard

### 架构模式
- **模块化架构**: 服务器端按功能模块组织代码 (server/modules/)
- **组件化前端**: Vue 组件化开发 (client/components/)
- **GraphQL API**: 统一的数据查询接口
- **中间件模式**: Express 中间件处理请求流程 (server/middlewares/)
- **事件驱动**: 使用 EventEmitter2 进行事件处理
- **主题系统**: 支持自定义主题 (client/themes/)

### 测试策略
- Jest 用于单元测试
- Cypress 用于端到端测试
- 测试文件位于 `test/` 目录
- 运行测试: `npm test`
- E2E 测试: `npm run cypress:open`

### Git 工作流
- 主分支: `master`
- 功能分支: 基于需求创建功能分支
- 提交约定: 遵循常规提交格式
- 许可证: AGPL-3.0

## Domain Context

Wiki.js 是一个文档管理和知识共享平台，主要概念包括：

### 核心实体
- **页面**: 基本内容单元，支持 Markdown 格式
- **标签**: 内容分类和组织
- **用户**: 认证和授权系统
- **权限**: 细粒度的访问控制
- **主题**: 自定义外观和布局
- **模块**: 可扩展的功能插件

### 内容管理
- **版本控制**: 基于 Git 的内容版本管理
- **编辑器**: 多种编辑器支持 (Markdown, HTML, AsciiDoc 等)
- **渲染**: 服务端渲染和客户端渲染结合
- **搜索**: 内置搜索和外部搜索引擎集成

### 用户管理
- **认证**: 支持多种认证方式 (本地, OAuth, SAML, LDAP 等)
- **授权**: 基于角色的访问控制
- **用户组**: 用户分组管理
- **权限继承**: 页面和分类权限继承

## Important Constraints

### 技术约束
- **Node.js 版本**: >= 10.12
- **浏览器支持**: 现代浏览器，不支持 IE
- **数据库**: 必须使用支持的数据库之一
- **许可证**: AGPL-3.0，要求衍生作品开源

### 性能约束
- **内存使用**: 优化内存使用，支持大型 wiki
- **并发处理**: 支持多用户并发编辑
- **缓存策略**: 多层缓存提高性能
- **CDN 支持**: 静态资源 CDN 分发

### 安全约束
- **内容安全**: 防止 XSS 和内容注入
- **访问控制**: 严格的权限验证
- **数据加密**: 敏感数据加密存储
- **审计日志**: 操作审计和日志记录

## External Dependencies

### 认证提供者
- **本地认证**: 用户名密码认证
- **OAuth**: GitHub, Google, Facebook, Microsoft 等
- **SAML**: 企业级 SSO 解决方案
- **LDAP**: 企业目录服务集成
- **其他**: Discord, Slack, Twitch 等社交平台

### 存储系统
- **本地存储**: 文件系统存储
- **云存储**: Amazon S3, Azure Blob Storage, Google Cloud Storage
- **其他**: DigitalOcean Spaces, MinIO 等

### 搜索引擎
- **内置搜索**: 基于数据库的全文搜索
- **Elasticsearch**: 高性能搜索和分析
- **Solr**: 企业级搜索平台
- **Azure Search**: 微软云搜索服务

### 邮件服务
- **SMTP**: 标准 SMTP 邮件发送
- **SendGrid**: 邮件 delivery 服务
- **Amazon SES**: AWS 邮件服务
- **其他**: 支持多种邮件服务提供商

### 缓存系统
- **内存缓存**: 进程内缓存
- **Redis**: 分布式缓存
- **Memcached**: 高性能缓存系统

### 监控和分析
- **分析工具**: Google Analytics, Matomo 等
- **错误监控**: Sentry 集成
- **性能监控**: 内置性能指标
- **日志管理**: Winston 日志框架