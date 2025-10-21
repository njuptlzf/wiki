# ===========================================
# Wiki.js Development Makefile
# ===========================================

.PHONY: help start dev build test clean install lint ai-test ai-setup deploy deploy-sqlite check-env check-sqlite-config quick-dev quick-test pre-deploy

# 默认目标
help:
	@echo "Wiki.js Development Makefile"
	@echo "============================"
	@echo ""
	@echo "可用命令:"
	@echo "  start       - 生产模式启动服务器"
	@echo "  dev         - 开发模式启动服务器（热重载）"
	@echo "  build       - 构建前端资源"
	@echo "  watch       - 监听前端文件变化并自动构建"
	@echo "  test        - 运行测试套件（ESLint + Pug-lint + Jest）"
	@echo "  lint        - 运行代码检查（ESLint）"
	@echo "  clean       - 清理构建文件和依赖"
	@echo "  install     - 安装依赖（推荐使用yarn）"
	@echo ""
	@echo "AI功能相关命令:"
	@echo "  ai-test     - 运行AI配置管理功能测试"
	@echo "  ai-setup    - 验证AI模块安装和配置"
	@echo "  ai-dev      - 开发模式启动（带AI功能调试）"
	@echo ""
	@echo "部署相关命令:"
	@echo "  deploy      - 部署到生产环境（自动配置SQLite）"
	@echo "  deploy-sqlite - SQLite一键部署（推荐）"
	@echo "  check-env   - 检查环境配置"

# ===========================================
# 基本开发命令
# ===========================================

# 生产模式启动
start:
	@echo "🚀 启动Wiki.js生产服务器..."
	@if [ ! -f config.yml ]; then \
		echo "❌ 配置文件不存在，请先运行 make deploy 或 make check-sqlite-config"; \
		exit 1; \
	fi
	@if [ ! -d data ]; then \
		echo "❌ 数据目录不存在，请先运行 make deploy 或 make check-sqlite-config"; \
		exit 1; \
	fi
	@npm start || (echo "❌ 启动失败，请检查配置和日志" && exit 1)

# 开发模式启动（热重载）
dev:
	@echo "🔥 启动Wiki.js开发服务器..."
	@npm run dev

# 构建前端资源
build:
	@echo "🔨 构建前端资源..."
	@npm run build

# 监听文件变化并自动构建
watch:
	@echo "👀 监听文件变化并自动构建..."
	@npm run watch

# 运行完整测试套件
test:
	@echo "🧪 运行测试套件..."
	@npm test

# 代码检查
lint:
	@echo "🔍 运行代码检查..."
	@npx eslint --format codeframe --ext .js,.vue .

# 清理构建文件和依赖
clean:
	@echo "🧹 清理构建文件和依赖..."
	@rm -rf node_modules
	@rm -rf dist
	@rm -rf .nyc_output
	@rm -rf coverage
	@rm -rf test-results

# 安装依赖
install:
	@echo "📦 安装项目依赖..."
	@yarn install || npm install

# ===========================================
# AI功能相关命令
# ===========================================

# AI功能测试
ai-test:
	@echo "🤖 运行AI配置管理功能测试..."
	@node test-ai-implementation.js

# AI模块安装验证
ai-setup:
	@echo "🔧 验证AI模块安装和配置..."
	@echo "检查AI模块文件..."
	@test -f server/modules/ai/index.js && echo "✅ AI模块主文件存在" || echo "❌ AI模块主文件缺失"
	@test -f server/modules/ai/aiService.js && echo "✅ AI服务文件存在" || echo "❌ AI服务文件缺失"
	@test -f server/models/aiModels.js && echo "✅ AI模型数据库文件存在" || echo "❌ AI模型数据库文件缺失"
	@test -f client/components/admin/admin-ai.vue && echo "✅ AI管理界面存在" || echo "❌ AI管理界面缺失"
	@echo ""
	@echo "检查AI GraphQL API..."
	@test -f server/graph/schemas/ai/index.js && echo "✅ AI GraphQL Schema存在" || echo "❌ AI GraphQL Schema缺失"
	@test -f server/graph/resolvers/ai/index.js && echo "✅ AI GraphQL Resolvers存在" || echo "❌ AI GraphQL Resolvers缺失"
	@echo ""
	@echo "🎉 AI模块安装验证完成！"

# 开发模式启动（带AI调试）
ai-dev:
	@echo "🔥 启动开发服务器（带AI功能调试）..."
	@NODE_ENV=development npm run dev

# ===========================================
# 部署相关命令
# ===========================================

# 部署到生产环境
deploy: check-sqlite-config
	@echo "🚢 部署到生产环境..."
	@echo "1. 检查环境配置..."
	@$(MAKE) check-env
	@echo ""
	@echo "2. 构建前端资源..."
	@$(MAKE) build
	@echo ""
	@echo "3. 运行测试..."
	@$(MAKE) test
	@echo ""
	@echo "4. 启动生产服务器..."
	@if [ ! -f config.yml ]; then \
		echo "📋 创建SQLite配置文件..."; \
		cp config.sample.yml config.yml; \
		sed -i 's/type: postgres/type: sqlite/' config.yml; \
		sed -i 's/storage: path\/to\/database.sqlite/storage: .\/data\/wiki.sqlite/' config.yml; \
	fi
	@echo "5. 初始化数据库..."
	@if [ ! -f data/wiki.sqlite ]; then \
		echo "创建数据目录..."; \
		mkdir -p data; \
		echo "数据库将由Wiki.js自动创建"; \
	fi
	@$(MAKE) start

# 检查环境配置
check-env:
	@echo "🔍 检查环境配置..."
	@node -e "console.log('Node.js版本:', process.version)"
	@node -e "console.log('平台信息:', process.platform, process.arch)"
	@echo ""
	@echo "检查关键依赖..."
	@npm list --depth=0 | grep -E "(apollo-server|vue|webpack|graphql)" || echo "⚠️ 某些关键依赖可能缺失"
	@echo ""
	@echo "检查配置文件..."
	@test -f config.yml && echo "✅ config.yml 存在" || echo "⚠️ config.yml 不存在，请复制 config.sample.yml"
	@echo ""
	@echo "检查端口占用..."
	@netstat -tulpn 2>/dev/null | grep :3000 && echo "⚠️ 端口3000被占用" || echo "✅ 端口3000可用"
	@echo ""
	@echo "环境检查完成！"

# 检查并配置SQLite数据库
check-sqlite-config:
	@echo "🔍 检查SQLite数据库配置..."
	@if [ ! -f config.yml ]; then \
		echo "📋 复制配置文件..."; \
		cp config.sample.yml config.yml; \
		sed -i 's/type: postgres/type: sqlite/' config.yml; \
		sed -i 's/storage: path\/to\/database.sqlite/storage: .\/data\/wiki.sqlite/' config.yml; \
		echo "✅ SQLite配置文件已创建"; \
	else \
		echo "✅ 配置文件已存在"; \
	fi
	@if [ ! -d data ]; then \
		echo "📁 创建数据目录..."; \
		mkdir -p data; \
	fi

# ===========================================
# 快捷命令
# ===========================================

# 一键开发环境启动
quick-dev: check-env dev

# 一键测试
quick-test: lint test

# 一键部署检查
pre-deploy: check-env test build
	@echo "✅ 预部署检查通过，可以进行部署！"

# 一键SQLite部署
deploy-sqlite: check-sqlite-config
	@echo "🗄️  SQLite一键部署..."
	@$(MAKE) check-env
	@echo ""
	@$(MAKE) build
	@echo ""
	@$(MAKE) test
	@echo ""
	@echo "📋 启动SQLite数据库服务器..."
	@$(MAKE) start