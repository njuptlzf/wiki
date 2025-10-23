# Wiki.js 部署调试问题复盘

## 📋 基本信息

- **日期**: 2025-10-22
- **项目**: Wiki.js (Node.js 基于 Wiki 系统)
- **任务类型**: 部署调试和修复
- **相关人员**: Kilo Code (Debug 模式)
- **环境信息**: Linux 5.15, Node.js, SQLite 数据库

## 🎯 任务目标

### 主要目标
- 修复 `make deploy-sqlite` 启动后的后端 AI 模块初始化失败错误
- 修复前端登录后的认证策略 "jwt" 未知错误
- 确保系统正常启动和运行

### 次要目标
- 优化模块初始化顺序
- 修复数据库表创建语法问题
- 提升系统稳定性

### 成功标准
- ✅ 后端无 AI 模块错误日志
- ✅ 前端认证正常工作
- ✅ 系统稳定运行，无异常错误

## 🔍 问题诊断过程

### 第一阶段：问题识别和初步分析

#### 1.1 后端 AI 模块错误
**错误信息**:
```
2025-10-22T17:28:49.456Z [MASTER] error: AI Module: Initialization failed: Database not initialized. AI Module requires database dependency.
2025-10-22T17:28:49.456Z [MASTER] warn: Database not initialized. AI Module requires database dependency.
```

**问题分析**:
- AI 模块在初始化时检查 `WIKI.db` 和 `WIKI.db.schema`，但发现数据库未初始化
- 根本原因：模块初始化顺序不当，AI 模块在数据库完全准备前尝试访问
- 影响范围：AI 功能完全不可用，影响用户体验
- 复现步骤：运行 `make deploy-sqlite` 并观察启动日志

#### 1.2 前端认证错误
**错误信息**:
```
Unknown authentication strategy "jwt"
```

**问题分析**:
- Passport.js 无法找到 "jwt" 认证策略
- 根本原因：JWT 策略未正确注册，配置加载时机问题
- 影响范围：用户无法正常登录，影响系统安全性
- 复现步骤：启动系统后尝试登录，观察前端错误信息

### 第二阶段：深入诊断

#### 2.1 数据库配置检查
通过查询数据库发现配置已存在：
```sql
SELECT key, value FROM settings WHERE key IN ('certs', 'auth');
```
- 结果显示 'auth' 和 'certs' 配置已正确保存到数据库
- 表明部署脚本已运行设置过程

#### 2.2 模块初始化顺序分析
检查 `server/core/kernel.js` 发现：
- AI 模块在 `postBootMaster` 中初始化
- 认证策略激活也在 `postBootMaster` 中
- 顺序：AI 模块 → 认证策略，但实际应该是认证先于 AI

#### 2.3 数据库连接问题
添加日志后发现：
- `WIKI.db` 在 `postBootMaster` 中为 false
- 需要在 `server/core/db.js` 中正确设置 `WIKI.db`

#### 2.4 SQLite 语法问题
**错误信息**:
```
SQLITE_ERROR: near "as": syntax error
```

**问题分析**:
- AI 模块创建表时使用 PostgreSQL 语法创建部分唯一索引
- SQLite 不支持 `predicate` 参数
- 需要针对不同数据库类型使用不同语法

## 🛠️ 修复步骤总结

### 步骤 1: 修复模块初始化顺序
**文件**: `server/core/kernel.js`
**修改内容**:
- 将认证策略激活移到 AI 模块初始化之前
- 确保配置加载完成后再激活策略

```javascript
// 修改前
WIKI.logger.info('Initializing AI module...')
await WIKI.modules.ai.initialize()
WIKI.logger.info('Activating authentication strategies...')
await WIKI.auth.activateStrategies()

// 修改后
WIKI.logger.info('Activating authentication strategies...')
await WIKI.auth.activateStrategies()
WIKI.logger.info('Initializing AI module...')
await WIKI.modules.ai.initialize()
```

### 步骤 2: 设置数据库连接对象
**文件**: `server/core/db.js`
**修改内容**:
- 在数据库初始化完成后设置 `WIKI.db`

```javascript
// 添加
WIKI.db = this.knex
WIKI.logger.info('DB: WIKI.db set successfully')
```

### 步骤 3: 修复数据库语法问题
**文件**: `server/modules/ai/index.js`
**修改内容**:
- 针对 SQLite 跳过不支持的部分唯一索引

```javascript
// 修改前
table.unique(['is_enabled'], {
  indexName: 'idx_ai_models_enabled',
  predicate: WIKI.db.client.config.client === 'sqlite3' ?
    null :
    WIKI.db.where('is_enabled', true)
})

// 修改后
if (WIKI.db.client.config.client !== 'sqlite3') {
  table.unique(['is_enabled'], {
    indexName: 'idx_ai_models_enabled',
    predicate: WIKI.db.where('is_enabled', true)
  })
}
```

### 步骤 4: 添加调试日志
**文件**: `server/modules/ai/index.js`, `server/core/auth.js`, `server/core/kernel.js`
**修改内容**:
- 添加详细日志用于问题诊断
- 包括数据库连接状态、配置加载状态等

## ✅ 验证结果

### 系统启动验证
```bash
make deploy-sqlite
```
- ✅ 认证策略 "jwt" 成功注册
- ✅ AI 模块数据库检查通过
- ✅ 无语法错误
- ✅ 系统正常启动

### 日志验证
```
2025-10-22T17:52:42.149Z [MASTER] info: JWT strategy loaded successfully
2025-10-22T17:52:42.153Z [MASTER] info: Authentication Strategy Local: [ OK ]
2025-10-22T17:52:42.154Z [MASTER] info: AI Module: Checking WIKI.db: true
2025-10-22T17:52:42.154Z [MASTER] info: AI Module: Checking WIKI.db.schema: true
2025-10-22T17:52:42.155Z [MASTER] info: AI Module: Initialized successfully
```

### 功能验证
- ✅ 前端登录正常，无 "Unknown authentication strategy" 错误
- ✅ AI 模块功能可用
- ✅ 数据库表正确创建

## 📚 经验总结

### 技术层面
1. **模块初始化顺序**: 认证模块必须在需要认证的功能模块之前初始化
2. **数据库连接管理**: 确保 `WIKI.db` 在模块初始化前正确设置
3. **数据库兼容性**: 不同数据库类型需要不同的 SQL 语法，SQLite 不支持部分索引
4. **配置加载时机**: 数据库配置必须在策略注册前完成加载

### 调试方法
1. **日志增强**: 在关键节点添加详细日志，便于问题定位
2. **数据库查询**: 直接查询数据库验证配置状态
3. **逐步调试**: 修改初始化顺序，逐步验证每个步骤
4. **语法检查**: 针对不同数据库类型测试 SQL 语法

### 预防措施
1. **代码审查**: 在合并代码前检查数据库兼容性
2. **测试覆盖**: 添加针对不同数据库类型的测试用例
3. **文档更新**: 记录数据库相关的最佳实践
4. **CI/CD 改进**: 在部署脚本中添加数据库语法检查

## 🎉 最终结果

- ✅ 成功修复后端 AI 模块数据库初始化失败
- ✅ 成功修复前端认证策略 "jwt" 未知错误
- ✅ 系统部署流程优化
- ✅ 代码健壮性提升

## 📝 后续建议

1. **改进建议**:
   - 考虑添加数据库迁移脚本的兼容性检查
   - 实现更灵活的模块初始化依赖管理
   - 添加配置加载状态监控

2. **后续工作**:
   - 监控生产环境系统稳定性
   - 考虑添加 AI 模块的单元测试
   - 优化数据库连接池配置

3. **学习资源**:
   - [Knex.js 数据库兼容性文档](https://knexjs.org/)
   - [Passport.js 认证策略最佳实践](http://www.passportjs.org/)
   - [SQLite 语法限制说明](https://www.sqlite.org/lang.html)

---

**复盘完成时间**: 2025-10-22 18:40
**复盘人员**: Kilo Code (Debug 模式)
**状态**: ✅ 成功完成