# Wiki.js Makefile 使用指南

## 概述

本项目现已配备完整的 Makefile，支持便捷的项目管理和 AI 功能开发。Makefile 提供了标准化的命令接口，大大简化了开发、测试和部署流程。

## 快速开始

### 基本命令

```bash
# 查看所有可用命令
make help

# 启动生产服务器
make start

# 启动开发服务器（热重载）
make dev

# 构建前端资源
make build

# 运行测试套件
make test

# 代码检查
make lint
```

### AI 功能专用命令

```bash
# 运行 AI 配置管理功能测试
make ai-test

# 验证 AI 模块安装和配置
make ai-setup

# 开发模式启动（带 AI 功能调试）
make ai-dev
```

### 部署相关命令

```bash
# 环境检查
make check-env

# 预部署检查
make pre-deploy

# 一键部署
make deploy
```

## 命令详解

### 开发阶段命令

| 命令 | 说明 | 使用场景 |
|------|------|----------|
| `make dev` | 开发模式启动，带热重载 | 日常开发 |
| `make watch` | 监听文件变化自动构建 | 前端开发 |
| `make build` | 构建生产版本前端资源 | 发布前准备 |
| `make test` | 运行完整测试套件 | 代码提交前 |
| `make lint` | 代码质量检查 | 持续集成 |

### AI 功能开发命令

| 命令 | 说明 | 使用场景 |
|------|------|----------|
| `make ai-test` | AI 配置管理功能测试 | AI 功能验证 |
| `make ai-setup` | AI 模块安装验证 | 环境准备 |
| `make ai-dev` | AI 开发模式启动 | AI 功能开发 |

### 部署阶段命令

| 命令 | 说明 | 使用场景 |
|------|------|----------|
| `make check-env` | 环境配置检查 | 部署前准备 |
| `make pre-deploy` | 预部署检查 | 正式部署前 |
| `make deploy` | 一键部署 | 生产部署 |

## 推荐工作流程

### 日常开发
```bash
# 1. 环境检查
make check-env

# 2. 启动开发服务器
make dev

# 3. 在另一个终端中监听文件变化
make watch
```

### AI 功能开发
```bash
# 1. 验证 AI 模块安装
make ai-setup

# 2. 启动 AI 开发模式
make ai-dev

# 3. 运行 AI 功能测试
make ai-test
```

### 发布部署
```bash
# 1. 预部署检查
make pre-deploy

# 2. 如果检查通过，执行部署
make deploy
```

## 环境要求

- **Make**: 确保系统已安装 make 工具
- **Node.js**: >= 10.12 (推荐使用 nvm 管理)
- **Yarn** 或 **npm**: 用于包管理
- **Git**: 版本控制

## 故障排除

### 常见问题

1. **make 命令不存在**
   ```bash
   # Ubuntu/Debian
   sudo apt-get install make

   # CentOS/RHEL
   sudo yum install make

   # macOS
   brew install make
   ```

2. **Node.js 版本过低**
   ```bash
   # 使用 nvm 安装指定版本
   nvm install 16
   nvm use 16
   ```

3. **端口 3000 被占用**
   ```bash
   # 检查端口占用
   lsof -i :3000

   # 修改配置文件中的端口
   # 编辑 config.yml 文件
   ```

## 扩展开发

如需添加新的 Makefile 目标，请遵循以下格式：

```makefile
# 新功能名称
new-feature:
	@echo "执行新功能..."
	# 你的命令
```

## 相关文件

- `Makefile` - 主构建文件
- `package.json` - Node.js 项目配置
- `test-ai-implementation.js` - AI 功能测试脚本
- `config.sample.yml` - 配置文件示例

## 支持

如有问题或建议，请查阅项目文档或提交 Issue。