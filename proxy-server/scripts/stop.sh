#!/bin/bash

# 服务停止脚本
# 用于停止CORS代理服务器

set -e

APP_NAME="cors-proxy-server"

echo "⏹️  停止 $APP_NAME 服务..."

# 检查PM2是否安装
if ! command -v pm2 &> /dev/null; then
    echo "❌ PM2未安装"
    exit 1
fi

# 检查服务是否运行
if pm2 list | grep -q "$APP_NAME"; then
    echo "🔍 找到服务: $APP_NAME"
    
    # 优雅停止服务
    echo "⏳ 正在停止服务..."
    pm2 stop "$APP_NAME"
    
    # 等待停止完成
    sleep 2
    
    # 检查停止状态
    if pm2 list | grep -q "$APP_NAME.*stopped"; then
        echo "✅ 服务已停止"
    else
        echo "⚠️  服务可能未完全停止"
    fi
    
    # 显示当前状态
    echo ""
    echo "📋 当前状态:"
    pm2 show "$APP_NAME" | grep -E "(name|status|pid)"
    
else
    echo "ℹ️  服务未运行或不存在"
fi

echo ""
echo "📝 其他操作:"
echo "   重启服务: ./scripts/start.sh"
echo "   查看日志: pm2 logs $APP_NAME"
echo "   删除服务: pm2 delete $APP_NAME"