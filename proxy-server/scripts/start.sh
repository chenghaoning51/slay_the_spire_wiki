#!/bin/bash

# 服务启动脚本
# 用于启动CORS代理服务器

set -e

APP_NAME="cors-proxy-server"
APP_DIR="/home/$(whoami)/cors-proxy-server"

echo "🚀 启动 $APP_NAME 服务..."

# 检查应用目录
if [ ! -d "$APP_DIR" ]; then
    echo "❌ 应用目录不存在: $APP_DIR"
    echo "   请先运行部署脚本: ./scripts/deploy.sh"
    exit 1
fi

# 进入应用目录
cd "$APP_DIR"

# 检查必要文件
if [ ! -f "server.js" ]; then
    echo "❌ 服务器文件不存在: server.js"
    exit 1
fi

if [ ! -f "ecosystem.config.js" ]; then
    echo "❌ PM2配置文件不存在: ecosystem.config.js"
    exit 1
fi

# 检查环境变量文件
if [ ! -f ".env" ]; then
    echo "❌ 环境变量文件不存在: .env"
    echo "   请复制并配置: cp .env.example .env"
    exit 1
fi

# 检查PM2是否安装
if ! command -v pm2 &> /dev/null; then
    echo "❌ PM2未安装，请先安装: npm install -g pm2"
    exit 1
fi

# 停止现有服务 (如果运行中)
echo "⏹️  停止现有服务..."
pm2 stop "$APP_NAME" 2>/dev/null || echo "   服务未运行"

# 启动服务
echo "🚀 启动服务..."
pm2 start ecosystem.config.js

# 保存PM2配置
pm2 save

# 等待服务启动
echo "⏳ 等待服务启动..."
sleep 3

# 检查服务状态
if pm2 list | grep -q "$APP_NAME.*online"; then
    echo "✅ 服务启动成功"
    
    # 显示服务信息
    echo ""
    echo "📋 服务信息:"
    pm2 show "$APP_NAME" | grep -E "(name|status|pid|cpu|memory|uptime)"
    
    # 检查健康状态
    echo ""
    echo "🏥 检查健康状态..."
    PORT=$(grep "^PORT=" .env | cut -d'=' -f2 || echo "3001")
    
    if curl -s "http://localhost:$PORT/health" | grep -q "healthy"; then
        echo "✅ 健康检查通过"
    else
        echo "⚠️  健康检查失败，服务可能未完全启动"
    fi
    
    echo ""
    echo "🔗 服务地址:"
    echo "   健康检查: http://localhost:$PORT/health"
    echo "   API端点: http://localhost:$PORT/api/bilibili/*"
    
else
    echo "❌ 服务启动失败"
    echo ""
    echo "📋 错误日志:"
    pm2 logs "$APP_NAME" --lines 10
    exit 1
fi