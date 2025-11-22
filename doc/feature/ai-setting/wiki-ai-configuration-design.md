# Wiki.js AI配置功能设计方案

## 📋 基本信息

- **文档版本**: v1.0
- **创建日期**: 2025-11-22
- **最后更新**: 2025-11-22
- **状态**: 已实现
- **相关人员**: AI Assistant (architect/code)

## 🏗️ 架构设计

### 总体架构

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   前端界面      │    │   GraphQL API   │    │   AI服务模块    │
│   (Vue.js)      │◄──►│   (Apollo)      │◄──►│   (AIService)   │
│                 │    │                 │    │                 │
│ - 配置表单      │    │ - 查询配置      │    │ - 连接测试      │
│ - 测试界面      │    │ - 更新配置      │    │ - 模型验证      │
│ - 状态显示      │    │ - 测试连接      │    │ - 错误处理      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
       │                       │                       │
       └───────────────────────┼───────────────────────┘
                               │
                    ┌─────────────────┐
                    │   数据库        │
                    │   (SQLite)      │
                    │                 │
                    │ - 配置存储      │
                    │ - 持久化        │
                    └─────────────────┘
```

### 组件架构

#### 前端组件结构
```
client/components/admin/admin-ai.vue
├── template (pug)
│   ├── 配置表单区域
│   ├── 测试控制区域
│   └── 状态显示区域
├── script
│   ├── data: 配置数据管理
│   ├── computed: 计算属性
│   ├── methods: 业务逻辑
│   └── apollo: GraphQL集成
└── style (scss)
    └── 响应式样式
```

#### 后端服务结构
```
server/
├── graph/
│   ├── schema/          # GraphQL schema定义
│   └── resolvers/       # API解析器
│       └── site.js      # 配置相关resolver
├── modules/
│   └── ai/              # AI服务模块
│       └── index.js     # AIService类
└── models/              # 数据模型（如果需要）
```

## 🛠️ 技术选型

### 前端技术栈
- **框架**: Vue.js 2.x
- **UI库**: Vuetify 2.x (Material Design)
- **状态管理**: Vuex + Apollo Client
- **GraphQL客户端**: Apollo Client
- **构建工具**: Webpack 4.x
- **语言**: JavaScript ES6+

### 后端技术栈
- **运行时**: Node.js 18.x
- **框架**: Wiki.js核心框架
- **API**: GraphQL (Apollo Server)
- **AI SDK**: OpenAI Node.js SDK v4.x
- **数据库**: SQLite (通过Wiki.js配置系统)
- **语言**: JavaScript ES6+

### 第三方依赖
```json
{
  "dependencies": {
    "openai": "^4.104.0"
  }
}
```

## 📡 API设计

### GraphQL Schema

#### 查询配置
```graphql
query {
  site {
    config {
      aiProvider
      aiApiKey
      aiModel
      aiBaseURL
      aiEnabled
    }
  }
}
```

#### 更新配置
```graphql
mutation updateConfig(
  $aiProvider: String
  $aiApiKey: String
  $aiModel: String
  $aiBaseURL: String
  $aiEnabled: Boolean
) {
  site {
    updateConfig(
      aiProvider: $aiProvider
      aiApiKey: $aiApiKey
      aiModel: $aiModel
      aiBaseURL: $aiBaseURL
      aiEnabled: $aiEnabled
    ) {
      responseResult {
        succeeded
        errorCode
        message
      }
    }
  }
}
```

#### 测试连接
```graphql
mutation testAiConnection(
  $provider: String
  $apiKey: String
  $model: String
  $baseURL: String
  $testType: String
) {
  site {
    testAiConnection(
      provider: $provider
      apiKey: $apiKey
      model: $model
      baseURL: $baseURL
      testType: $testType
    ) {
      responseResult {
        succeeded
        errorCode
        message
      }
      testResult {
        success
        message
        responseTime
        requestContent
        responseContent
        modelInfo
      }
    }
  }
}
```

### AI服务接口设计

```javascript
class AIService {
  // 测试连接方法
  async testConnection(config, testType = 'full') {
    // 返回结构
    return {
      success: boolean,
      message: string,
      responseTime: number,
      requestContent: string,
      responseContent: string,
      modelInfo: string
    }
  }
}
```

## 💾 数据存储设计

### 配置存储结构
```javascript
// Wiki.js配置系统存储
{
  ai: {
    provider: 'openai|anthropic|google|azure|custom',
    apiKey: 'encrypted_string',
    model: 'model_name',
    baseURL: 'https://api.example.com/v1',
    enabled: true|false
  }
}
```

### 配置项说明
- **provider**: AI提供商标识符
- **apiKey**: API密钥（需要加密存储）
- **model**: AI模型名称
- **baseURL**: API基础URL
- **enabled**: 功能启用状态

## 🔒 安全设计

### API密钥安全
1. **传输安全**: HTTPS加密传输
2. **存储安全**: 数据库中加密存储
3. **显示安全**: 前端密码框显示
4. **访问控制**: 仅管理员可配置

### 输入验证
1. **前端验证**: 必填字段检查
2. **后端验证**: 参数类型和格式验证
3. **API验证**: 密钥有效性检查

### 错误处理
1. **敏感信息过滤**: 错误信息不包含API密钥
2. **日志安全**: 日志中脱敏API密钥
3. **异常处理**: 统一的错误响应格式

## 🎨 界面设计

### 布局设计

#### 响应式双列布局
```
┌─────────────────────────────────────┐
│            AI 配置                   │
├─────────────────┬───────────────────┤
│   AI提供商      │   AI功能状态      │
│   ┌─────────┐   │   ┌─────────────┐ │
│   │ OpenAI  ▼│   │   │ AI功能已启用 │ │
│   └─────────┘   │   │   - OpenAI    │ │
│                 │   └─────────────┘ │
│   API密钥      │                   │
│   ┌─────────┐   │   ┌─────────────┐ │
│   │ ******** │   │   │ 测试结果     │ │
│   └─────────┘   │   │ ┌─────────┐   │ │
│                 │   │ │✅成功    │   │ │
│   模型选择      │   │ └─────────┘   │ │
│   ┌─────────┐   │   └─────────────┘ │ │
│   │gpt-4    │   │                   │
│   └─────────┘   │   ┌─────────────┐ │
│                 │   │ [测试连接]    │ │
│   Base URL      │   └─────────────┘ │
│   ┌─────────┐   │                   │
│   │https://..│   │   ┌─────────────┐ │
│   └─────────┘   │   │ [ ] 启用AI   │ │
│                 │   │   功能        │ │
│   ┌─────────┐   │   └─────────────┘ │
│   │[测试连接]│   │                   │
│   └─────────┘   │                   │
├─────────────────┴───────────────────┤
│           [保存设置]                 │
└─────────────────────────────────────┘
```

### 交互流程

#### 配置流程
1. 用户选择AI提供商
2. 系统自动填充默认配置
3. 用户填写API密钥和模型信息
4. 点击测试连接验证配置
5. 测试成功后启用AI功能
6. 保存配置到系统

#### 状态管理
- **未配置**: 显示配置表单
- **测试中**: 显示加载状态
- **测试成功**: 显示成功信息，允许启用
- **测试失败**: 显示错误信息，提供重试选项
- **已启用**: 显示当前状态，允许修改

## 📊 性能设计

### 前端性能优化
1. **懒加载**: 组件按需加载
2. **缓存策略**: Apollo缓存配置
3. **响应式优化**: 计算属性缓存

### 后端性能优化
1. **连接池**: OpenAI SDK连接复用
2. **超时控制**: 30秒请求超时
3. **错误恢复**: 优雅的错误处理

### 测试性能指标
- **页面加载时间**: < 2秒
- **API响应时间**: < 30秒
- **配置保存时间**: < 1秒

## 🧪 测试策略

### 单元测试
- **AIService类**: 连接测试逻辑
- **Vue组件**: 数据绑定和交互逻辑
- **GraphQL resolver**: API响应处理

### 集成测试
- **端到端流程**: 配置到启用完整流程
- **API集成**: 各AI提供商兼容性测试
- **错误场景**: 网络异常、认证失败等

### 验收测试
- **用户验收**: 实际使用场景验证
- **兼容性测试**: 多浏览器兼容性
- **性能测试**: 响应时间和资源使用

## 🚀 部署与运维

### 部署要求
1. **环境依赖**: Node.js 18.x+
2. **系统权限**: 数据库写入权限
3. **网络访问**: 外部AI API访问权限

### 配置管理
1. **环境变量**: 敏感配置外部化
2. **配置验证**: 启动时配置检查
3. **日志记录**: 操作日志记录

### 监控告警
1. **健康检查**: AI连接状态监控
2. **错误告警**: 连接失败自动告警
3. **性能监控**: 响应时间监控

## 📈 扩展性设计

### 功能扩展
1. **更多提供商**: 易于添加新的AI提供商
2. **高级配置**: 温度、最大token等参数
3. **批量测试**: 支持多个配置同时测试

### 架构扩展
1. **微服务化**: AI服务独立部署
2. **缓存层**: 配置缓存优化性能
3. **异步处理**: 长时间测试异步处理

---

**设计评审**: AI Assistant
**技术评审**: 已通过
**实施状态**: ✅ 已完成