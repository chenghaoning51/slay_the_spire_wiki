#!/bin/bash

# 代码部署脚本
# 用于部署CORS代理服务器到生产环境

set -e  # 遇到错误立即退出

# 配置变量
APP_NAME="cors-proxy-server"
APP_DIR="/home/$(whoami)/cors-proxy-server"
BACKUP_DIR="/home/$(whoami)/backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")

echo "🚀 开始部署 $APP_NAME..."

# 检查当前目录是否为项目根目录
if [ ! -f "server.js" ] || [ ! -f "package.json" ]; then
    echo "❌ 请在proxy-server目录下运行此脚本"
    exit 1
fi

# 创建备份目录
echo "📁 创建备份目录..."
mkdir -p "$BACKUP_DIR"

# 备份现有部署 (如果存在)
if [ -d "$APP_DIR" ] && [ "$(ls -A $APP_DIR)" ]; then
    echo "💾 备份现有部署..."
    tar -czf "$BACKUP_DIR/${APP_NAME}_backup_${TIMESTAMP}.tar.gz" -C "$APP_DIR" . || true
    echo "✅ 备份保存到: $BACKUP_DIR/${APP_NAME}_backup_${TIMESTAMP}.tar.gz"
fi

# 停止现有服务 (如果运行中)
echo "⏹️  停止现有服务..."
pm2 stop "$APP_NAME" 2>/dev/null || echo "   服务未运行，跳过停止操作"

# 创建应用目录
echo "📁 准备应用目录..."
mkdir -p "$APP_DIR"
mkdir -p "$APP_DIR/logs"

# 复制文件到部署目录
echo "📋 复制应用文件..."
rsync -av --exclude='node_modules' \
          --exclude='coverage' \
          --exclude='tests' \
          --exclude='.git' \
          --exclude='*.log' \
          --exclude='.env' \
          . "$APP_DIR/"

# 进入应用目录
cd "$APP_DIR"

# 检查Node.js版本
echo "🔍 检查Node.js版本..."
NODE_VERSION=$(node --version)
echo "   当前Node.js版本: $NODE_VERSION"

MAJOR_VERSION=$(echo $NODE_VERSION | cut -d'.' -f1 | sed 's/v//')
if [ "$MAJOR_VERSION" -lt 18 ]; then
    echo "❌ Node.js版本过低，需要18.x或更高版本"
    exit 1
fi

# 安装依赖
echo "📦 安装生产依赖..."
npm ci --only=production

# 检查环境变量文件
if [ ! -f ".env" ]; then
    if [ -f ".env.example" ]; then
        echo "⚙️  创建环境变量文件..."
        cp .env.example .env
        echo "⚠️  请编辑 .env 文件配置正确的环境变量"
    else
        echo "❌ 未找到环境变量配置文件"
        exit 1
    fi
fi

# 验证配置文件
echo "🔍 验证配置文件..."
if node -e "require('./config/index.js'); console.log('✅ 配置文件验证通过')"; then
    echo "   配置验证成功"
else
    echo "❌ 配置文件验证失败"
    exit 1
fi

# 运行测试 (如果存在)
if [ -d "tests" ] && [ -f "jest.config.js" ]; then
    echo "🧪 运行测试..."
    npm test || {
        echo "⚠️  测试失败，但继续部署"
    }
fi

# 设置文件权限
echo "🔐 设置文件权限..."
chmod +x scripts/*.sh 2>/dev/null || true
chmod 644 *.js *.json *.md 2>/dev/null || true

# 清理旧的日志文件 (保留最近7天)
echo "🧹 清理旧日志文件..."
find logs/ -name "*.log" -type f -mtime +7 -delete 2>/dev/null || true

# 更新PM2应用配置
echo "⚙️  更新PM2配置..."
pm2 delete "$APP_NAME" 2>/dev/null || echo "   应用不存在，跳过删除"

# 启动应用
echo "🚀 启动应用..."
pm2 start ecosystem.config.js

# 保存PM2配置
echo "💾 保存PM2配置..."
pm2 save

# 等待服务启动
echo "⏳ 等待服务启动..."
sleep 5

# 检查服务状态
echo "🔍 检查服务状态..."
if pm2 list | grep -q "$APP_NAME.*online"; then
    echo "✅ 服务启动成功"
    
    # 检查健康状态
    echo "🏥 检查服务健康状态..."
    sleep 2
    
    PORT=$(grep "^PORT=" .env | cut -d'=' -f2 || echo "3001")
    if curl -s "http://localhost:$PORT/health" > /dev/null; then
        echo "✅ 健康检查通过"
    else
        echo "⚠️  健康检查失败，请检查服务日志"
    fi
else
    echo "❌ 服务启动失败"
    echo "📋 查看错误日志:"
    pm2 logs "$APP_NAME" --lines 20
    exit 1
fi

# 显示部署信息
echo ""
echo "🎉 部署完成！"
echo ""
echo "📋 部署信息:"
echo "   应用名称: $APP_NAME"
echo "   部署目录: $APP_DIR"
echo "   备份位置: $BACKUP_DIR/${APP_NAME}_backup_${TIMESTAMP}.tar.gz"
echo "   服务端口: $(grep "^PORT=" .env | cut -d'=' -f2 || echo "3001")"
echo ""
echo "📝 常用命令:"
echo "   查看状态: pm2 status"
echo "   查看日志: pm2 logs $APP_NAME"
echo "   重启服务: pm2 restart $APP_NAME"
echo "   停止服务: pm2 stop $APP_NAME"
echo ""
echo "🔗 服务地址:"
echo "   健康检查: http://localhost:$(grep "^PORT=" .env | cut -d'=' -f2 || echo "3001")/health"
echo "   API端点: http://localhost:$(grep "^PORT=" .env | cut -d'=' -f2 || echo "3001")/api/bilibili/*"