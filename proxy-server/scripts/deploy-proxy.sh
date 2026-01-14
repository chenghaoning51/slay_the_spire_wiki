#!/bin/bash

# 代理服务器部署脚本
# 用途: 上传代码、安装依赖、配置环境变量、启动服务

set -e

# 配置变量
SERVER_IP="115.29.208.35"
SERVER_USER="deploy"
DEPLOY_PATH="/opt/cors-proxy"
LOCAL_PATH="./proxy-server"

echo "=== 代理服务器部署开始 ==="

# 检查本地文件
if [ ! -d "$LOCAL_PATH" ]; then
    echo "错误: 找不到代理服务器目录 $LOCAL_PATH"
    exit 1
fi

if [ ! -f "$LOCAL_PATH/package.json" ]; then
    echo "错误: 找不到package.json文件"
    exit 1
fi

# 检查SSH连接
echo "测试SSH连接..."
if ! ssh -o ConnectTimeout=10 $SERVER_USER@$SERVER_IP "echo 'SSH连接成功'"; then
    echo "错误: 无法连接到服务器 $SERVER_USER@$SERVER_IP"
    echo "请确保:"
    echo "1. 服务器IP地址正确"
    echo "2. SSH密钥已配置"
    echo "3. deploy用户已创建"
    exit 1
fi

# 创建部署包
echo "创建部署包..."
TEMP_DIR=$(mktemp -d)
PACKAGE_NAME="cors-proxy-$(date +%Y%m%d-%H%M%S).tar.gz"

# 复制文件到临时目录
cp -r $LOCAL_PATH/* $TEMP_DIR/

# 排除不需要的文件
rm -rf $TEMP_DIR/node_modules
rm -rf $TEMP_DIR/coverage
rm -rf $TEMP_DIR/tests
rm -f $TEMP_DIR/.env*

# 创建压缩包
cd $TEMP_DIR
tar -czf /tmp/$PACKAGE_NAME .
cd - > /dev/null

# 清理临时目录
rm -rf $TEMP_DIR

echo "部署包已创建: /tmp/$PACKAGE_NAME"

# 上传部署包到服务器
echo "上传代码到服务器..."
scp /tmp/$PACKAGE_NAME $SERVER_USER@$SERVER_IP:/tmp/

# 在服务器上执行部署
echo "在服务器上执行部署..."
ssh $SERVER_USER@$SERVER_IP << EOF
set -e

echo "=== 服务器端部署开始 ==="

# 停止现有服务
echo "停止现有服务..."
pm2 stop cors-proxy 2>/dev/null || echo "服务未运行"

# 备份现有代码
if [ -d "$DEPLOY_PATH" ]; then
    echo "备份现有代码..."
    sudo cp -r $DEPLOY_PATH $DEPLOY_PATH.backup.\$(date +%Y%m%d-%H%M%S) 2>/dev/null || true
fi

# 创建部署目录
echo "创建部署目录..."
sudo mkdir -p $DEPLOY_PATH
sudo chown -R $USER:$USER $DEPLOY_PATH

# 解压新代码
echo "解压新代码..."
cd $DEPLOY_PATH
tar -xzf /tmp/$PACKAGE_NAME

# 安装依赖
echo "安装依赖..."
npm install --production --no-audit --no-fund

# 创建环境配置文件
echo "配置环境变量..."
if [ ! -f .env.production ]; then
    cat > .env.production << 'ENVEOF'
# 生产环境配置
NODE_ENV=production
PORT=3001
HOST=0.0.0.0

# CORS配置
CORS_ORIGINS=http://localhost:5173,https://your-domain.com
CORS_CREDENTIALS=false

# B站API配置
BILIBILI_API_BASE=https://api.bilibili.com
REQUEST_TIMEOUT=10000

# 安全配置
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
MAX_REQUEST_SIZE=1mb

# 日志配置
LOG_LEVEL=info
LOG_FILE=/var/log/cors-proxy/app.log

# 监控配置
HEALTH_CHECK_ENABLED=true
ENVEOF
    echo "已创建默认环境配置文件，请根据需要修改 .env.production"
fi

# 创建日志目录
sudo mkdir -p /var/log/cors-proxy
sudo chown -R $USER:$USER /var/log/cors-proxy

# 验证配置
echo "验证配置..."
if node -e "require('./config/index.js')"; then
    echo "配置验证通过"
else
    echo "错误: 配置验证失败"
    exit 1
fi

# 启动服务
echo "启动代理服务器..."
pm2 start ecosystem.config.js --env production

# 保存PM2配置
pm2 save

# 等待服务启动
sleep 5

# 检查服务状态
if pm2 describe cors-proxy > /dev/null; then
    echo "服务启动成功"
    pm2 status cors-proxy
else
    echo "错误: 服务启动失败"
    pm2 logs cors-proxy --lines 20
    exit 1
fi

# 测试健康检查
echo "测试健康检查..."
if curl -f -s http://localhost:3001/health > /dev/null; then
    echo "健康检查通过"
else
    echo "警告: 健康检查失败，请检查服务状态"
fi

# 清理部署包
rm -f /tmp/$PACKAGE_NAME

echo "=== 服务器端部署完成 ==="
EOF

# 清理本地部署包
rm -f /tmp/$PACKAGE_NAME

# 最终验证
echo "最终验证..."
if ssh $SERVER_USER@$SERVER_IP "curl -f -s http://localhost:3001/health" > /dev/null; then
    echo "✅ 部署成功！代理服务器正在运行"
    echo ""
    echo "服务信息:"
    ssh $SERVER_USER@$SERVER_IP "pm2 status cors-proxy"
    echo ""
    echo "访问地址:"
    echo "- 健康检查: http://$SERVER_IP/health"
    echo "- API端点: http://$SERVER_IP/api/bilibili/*"
else
    echo "❌ 部署可能存在问题，请检查服务状态"
    echo "查看日志: ssh $SERVER_USER@$SERVER_IP 'pm2 logs cors-proxy'"
fi

echo "=== 代理服务器部署完成 ==="