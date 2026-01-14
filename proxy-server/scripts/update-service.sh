#!/bin/bash

# 代理服务器更新脚本
# 用途: 快速更新代码并重启服务，用于日常维护

set -e

# 配置变量
SERVER_IP="115.29.208.35"
SERVER_USER="deploy"
DEPLOY_PATH="/opt/cors-proxy"

echo "=== 代理服务器更新开始 ==="

# 检查参数
UPDATE_TYPE=${1:-"code"}  # code, config, restart

case $UPDATE_TYPE in
    "code")
        echo "更新类型: 代码更新"
        ;;
    "config")
        echo "更新类型: 配置更新"
        ;;
    "restart")
        echo "更新类型: 服务重启"
        ;;
    *)
        echo "使用方法: $0 [code|config|restart]"
        echo "  code    - 更新代码并重启服务"
        echo "  config  - 仅更新配置文件"
        echo "  restart - 仅重启服务"
        exit 1
        ;;
esac

# 检查SSH连接
if ! ssh -o ConnectTimeout=10 $SERVER_USER@$SERVER_IP "echo 'SSH连接成功'" > /dev/null; then
    echo "错误: 无法连接到服务器"
    exit 1
fi

if [ "$UPDATE_TYPE" = "code" ]; then
    # 代码更新
    echo "准备代码更新包..."
    TEMP_DIR=$(mktemp -d)
    PACKAGE_NAME="cors-proxy-update-$(date +%Y%m%d-%H%M%S).tar.gz"
    
    # 只打包必要的文件
    cp -r ./proxy-server/* $TEMP_DIR/
    rm -rf $TEMP_DIR/node_modules
    rm -rf $TEMP_DIR/coverage
    rm -rf $TEMP_DIR/tests
    rm -f $TEMP_DIR/.env*
    
    cd $TEMP_DIR
    tar -czf /tmp/$PACKAGE_NAME .
    cd - > /dev/null
    rm -rf $TEMP_DIR
    
    # 上传更新包
    echo "上传更新包..."
    scp /tmp/$PACKAGE_NAME $SERVER_USER@$SERVER_IP:/tmp/
    
    # 在服务器上执行更新
    ssh $SERVER_USER@$SERVER_IP << EOF
set -e

echo "执行代码更新..."

# 备份当前版本
cp -r $DEPLOY_PATH $DEPLOY_PATH.backup.\$(date +%Y%m%d-%H%M%S)

# 停止服务
pm2 stop cors-proxy

# 备份配置文件
cp $DEPLOY_PATH/.env.production /tmp/env.backup 2>/dev/null || true

# 解压新代码
cd $DEPLOY_PATH
tar -xzf /tmp/$PACKAGE_NAME

# 恢复配置文件
cp /tmp/env.backup .env.production 2>/dev/null || true

# 安装依赖
npm install --production --no-audit --no-fund

# 启动服务
pm2 start ecosystem.config.js --env production

# 清理
rm -f /tmp/$PACKAGE_NAME
rm -f /tmp/env.backup

echo "代码更新完成"
EOF
    
    rm -f /tmp/$PACKAGE_NAME

elif [ "$UPDATE_TYPE" = "config" ]; then
    # 配置更新
    echo "上传配置文件..."
    
    if [ -f "./proxy-server/.env.production" ]; then
        scp ./proxy-server/.env.production $SERVER_USER@$SERVER_IP:$DEPLOY_PATH/
    fi
    
    if [ -f "./proxy-server/ecosystem.config.js" ]; then
        scp ./proxy-server/ecosystem.config.js $SERVER_USER@$SERVER_IP:$DEPLOY_PATH/
    fi
    
    # 重启服务以应用配置
    ssh $SERVER_USER@$SERVER_IP << EOF
cd $DEPLOY_PATH
pm2 restart cors-proxy
echo "配置更新完成"
EOF

elif [ "$UPDATE_TYPE" = "restart" ]; then
    # 服务重启
    ssh $SERVER_USER@$SERVER_IP << EOF
pm2 restart cors-proxy
echo "服务重启完成"
EOF
fi

# 验证服务状态
echo "验证服务状态..."
sleep 3

ssh $SERVER_USER@$SERVER_IP << 'EOF'
# 检查PM2状态
if pm2 describe cors-proxy > /dev/null 2>&1; then
    echo "✅ PM2服务状态正常"
    pm2 status cors-proxy
else
    echo "❌ PM2服务异常"
    pm2 logs cors-proxy --lines 10
    exit 1
fi

# 检查健康检查
if curl -f -s http://localhost:3001/health > /dev/null; then
    echo "✅ 健康检查通过"
else
    echo "❌ 健康检查失败"
    exit 1
fi

# 检查API端点
if curl -f -s "http://localhost:3001/api/bilibili/search?keyword=test" > /dev/null; then
    echo "✅ API端点正常"
else
    echo "⚠️  API端点可能有问题，请检查日志"
fi
EOF

if [ $? -eq 0 ]; then
    echo "✅ 更新成功完成"
    echo ""
    echo "服务访问地址:"
    echo "- 健康检查: http://$SERVER_IP/health"
    echo "- API测试: http://$SERVER_IP/api/bilibili/search?keyword=test"
    echo ""
    echo "管理命令:"
    echo "- 查看状态: ssh $SERVER_USER@$SERVER_IP 'pm2 status'"
    echo "- 查看日志: ssh $SERVER_USER@$SERVER_IP 'pm2 logs cors-proxy'"
    echo "- 重启服务: ssh $SERVER_USER@$SERVER_IP 'pm2 restart cors-proxy'"
else
    echo "❌ 更新过程中出现问题"
    echo "请检查服务器日志: ssh $SERVER_USER@$SERVER_IP 'pm2 logs cors-proxy'"
fi

echo "=== 代理服务器更新完成 ==="