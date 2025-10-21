#!/bin/bash

# Wiki.js 部署测试脚本
# 用于测试修复后的部署功能

set -e  # 遇到错误立即退出

echo "🚀 Wiki.js 部署功能测试开始..."
echo "========================================"

# 清理之前的状态
echo "🧹 清理之前的状态..."
if [ -f config.yml ]; then
    echo "  删除旧的配置文件..."
    rm config.yml
fi
if [ -d data ]; then
    echo "  删除旧的数据目录..."
    rm -rf data
fi

# 测试SQLite配置检查
echo ""
echo "🔧 测试SQLite配置..."
make check-sqlite-config

# 验证配置文件
echo ""
echo "✅ 验证配置文件..."
if [ -f config.yml ]; then
    echo "  配置文件已创建"
    grep -q "type: sqlite" config.yml && echo "  ✅ 数据库类型已设置为SQLite" || echo "  ❌ 数据库类型设置错误"
    grep -q "storage: ./data/wiki.sqlite" config.yml && echo "  ✅ 数据库文件路径已设置" || echo "  ❌ 数据库文件路径设置错误"
else
    echo "  ❌ 配置文件未创建"
    exit 1
fi

# 验证数据目录
if [ -d data ]; then
    echo "  ✅ 数据目录已创建"
else
    echo "  ❌ 数据目录未创建"
    exit 1
fi

# 测试环境检查
echo ""
echo "🔍 测试环境检查..."
make check-env

# 测试构建功能（可选，因为可能需要很长时间）
echo ""
echo "🔨 测试构建功能..."
echo "  注意：构建过程可能需要几分钟时间"
echo "  如果不需要测试构建，可以注释掉下面这行"
# make build

echo ""
echo "✅ 部署准备工作完成！"
echo ""
echo "📋 下一步操作："
echo "  1. 运行 'make ai-test' 测试AI功能"
echo "  2. 运行 'make deploy-sqlite' 进行完整部署"
echo "  3. 访问 http://localhost:3000 开始使用Wiki.js"
echo ""
echo "🎉 部署测试完成！"