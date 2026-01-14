#!/bin/bash

# 环境配置脚本
# 用于设置不同环境的配置文件

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "🔧 环境配置设置工具"
echo ""

# 显示可用环境
echo "📋 可用环境:"
echo "   1) development - 开发环境"
echo "   2) staging     - 测试环境"
echo "   3) production  - 生产环境"
echo "   4) custom      - 自定义配置"
echo ""

# 获取用户选择
if [ -z "$1" ]; then
    read -p "请选择环境 (1-4): " choice
else
    choice="$1"
fi

case $choice in
    1|development)
        ENV_FILE=".env.example"
        ENV_NAME="开发环境"
        ;;
    2|staging)
        ENV_FILE=".env.staging"
        ENV_NAME="测试环境"
        ;;
    3|production)
        ENV_FILE=".env.production"
        ENV_NAME="生产环境"
        ;;
    4|custom)
        echo ""
        read -p "请输入自定义配置文件名 (例: .env.custom): " ENV_FILE
        ENV_NAME="自定义环境"
        ;;
    *)
        echo "❌ 无效选择"
        exit 1
        ;;
esac

cd "$PROJECT_DIR"

# 检查源文件是否存在
if [ ! -f "$ENV_FILE" ]; then
    echo "❌ 配置文件不存在: $ENV_FILE"
    exit 1
fi

# 备份现有.env文件
if [ -f ".env" ]; then
    BACKUP_FILE=".env.backup.$(date +%Y%m%d_%H%M%S)"
    echo "💾 备份现有配置到: $BACKUP_FILE"
    cp .env "$BACKUP_FILE"
fi

# 复制配置文件
echo "📋 应用 $ENV_NAME 配置..."
cp "$ENV_FILE" .env

echo "✅ 配置已应用: $ENV_NAME"
echo ""

# 显示关键配置信息
echo "📋 当前配置摘要:"
echo "   环境: $(grep "^NODE_ENV=" .env | cut -d'=' -f2)"
echo "   端口: $(grep "^PORT=" .env | cut -d'=' -f2)"
echo "   日志级别: $(grep "^LOG_LEVEL=" .env | cut -d'=' -f2)"
echo "   CORS源: $(grep "^CORS_ORIGINS=" .env | cut -d'=' -f2)"

# 检查是否需要手动配置
echo ""
echo "⚠️  请检查以下配置项是否需要修改:"

# 检查CORS_ORIGINS
if grep -q "your-domain.com\|your-production-domain.com" .env; then
    echo "   🔸 CORS_ORIGINS: 需要设置实际的前端域名"
fi

# 检查ALLOWED_DOMAINS
if grep -q "^ALLOWED_DOMAINS=" .env && grep -q "your-domain.com" .env; then
    echo "   🔸 ALLOWED_DOMAINS: 需要设置实际的允许域名"
fi

# 提供编辑选项
echo ""
read -p "是否现在编辑配置文件? (y/N): " edit_choice

if [[ $edit_choice =~ ^[Yy]$ ]]; then
    if command -v nano &> /dev/null; then
        nano .env
    elif command -v vim &> /dev/null; then
        vim .env
    else
        echo "请手动编辑 .env 文件"
    fi
fi

# 验证配置
echo ""
echo "🔍 验证配置文件..."
if node -e "require('./config/index.js'); console.log('✅ 配置验证通过')" 2>/dev/null; then
    echo "✅ 配置文件有效"
else
    echo "❌ 配置文件验证失败，请检查语法"
    exit 1
fi

echo ""
echo "🎉 环境配置完成！"
echo ""
echo "📝 下一步操作:"
echo "   1. 检查配置: cat .env"
echo "   2. 启动服务: ./scripts/start.sh"
echo "   3. 查看日志: pm2 logs cors-proxy-server"