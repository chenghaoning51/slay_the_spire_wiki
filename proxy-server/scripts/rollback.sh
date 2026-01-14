#!/bin/bash

# 代理服务器回滚脚本
# 用途: 在部署出现问题时快速回滚到上一个版本

set -e

# 配置变量
SERVER_IP="115.29.208.35"
SERVER_USER="deploy"
DEPLOY_PATH="/opt/cors-proxy"

echo "=== 代理服务器回滚开始 ==="

# 检查SSH连接
if ! ssh -o ConnectTimeout=10 $SERVER_USER@$SERVER_IP "echo 'SSH连接成功'" > /dev/null; then
    echo "错误: 无法连接到服务器"
    exit 1
fi

# 在服务器上执行回滚
ssh $SERVER_USER@$SERVER_IP << 'EOF'
set -e

DEPLOY_PATH="/opt/cors-proxy"

echo "查找可用的备份版本..."

# 查找备份目录
BACKUPS=$(ls -1d ${DEPLOY_PATH}.backup.* 2>/dev/null | sort -r | head -5)

if [ -z "$BACKUPS" ]; then
    echo "错误: 没有找到备份版本"
    exit 1
fi

echo "可用的备份版本:"
i=1
for backup in $BACKUPS; do
    backup_name=$(basename $backup)
    backup_date=$(echo $backup_name | sed 's/.*backup\.//')
    echo "$i) $backup_date"
    i=$((i+1))
done

# 选择最新的备份（第一个）
SELECTED_BACKUP=$(echo $BACKUPS | cut -d' ' -f1)
BACKUP_DATE=$(basename $SELECTED_BACKUP | sed 's/.*backup\.//')

echo ""
echo "选择回滚到版本: $BACKUP_DATE"
echo "备份路径: $SELECTED_BACKUP"

# 确认回滚
read -p "确认回滚? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "回滚已取消"
    exit 0
fi

echo "开始回滚..."

# 停止当前服务
echo "停止当前服务..."
pm2 stop cors-proxy 2>/dev/null || echo "服务未运行"

# 备份当前版本（以防需要恢复）
if [ -d "$DEPLOY_PATH" ]; then
    echo "备份当前版本..."
    cp -r $DEPLOY_PATH ${DEPLOY_PATH}.backup.before-rollback.$(date +%Y%m%d-%H%M%S)
fi

# 恢复备份版本
echo "恢复备份版本..."
rm -rf $DEPLOY_PATH
cp -r $SELECTED_BACKUP $DEPLOY_PATH

# 进入部署目录
cd $DEPLOY_PATH

# 安装依赖（可能版本不同）
echo "安装依赖..."
npm install --production --no-audit --no-fund

# 启动服务
echo "启动服务..."
pm2 start ecosystem.config.js --env production

# 等待服务启动
sleep 5

# 检查服务状态
if pm2 describe cors-proxy > /dev/null 2>&1; then
    echo "✅ 服务启动成功"
    pm2 status cors-proxy
else
    echo "❌ 服务启动失败"
    pm2 logs cors-proxy --lines 20
    exit 1
fi

# 测试健康检查
echo "测试健康检查..."
if curl -f -s http://localhost:3001/health > /dev/null; then
    echo "✅ 健康检查通过"
else
    echo "⚠️  健康检查失败，但服务可能仍在启动中"
fi

echo ""
echo "✅ 回滚完成！"
echo "当前版本: $BACKUP_DATE"
echo ""
echo "如果回滚有问题，可以恢复到回滚前的版本:"
echo "最新备份: ${DEPLOY_PATH}.backup.before-rollback.$(date +%Y%m%d-%H%M%S)"

EOF

# 最终验证
echo "最终验证..."
sleep 3

if ssh $SERVER_USER@$SERVER_IP "curl -f -s http://localhost:3001/health" > /dev/null; then
    echo "✅ 回滚成功！服务正常运行"
    echo ""
    echo "服务信息:"
    ssh $SERVER_USER@$SERVER_IP "pm2 status cors-proxy"
    echo ""
    echo "访问地址:"
    echo "- 健康检查: http://$SERVER_IP/health"
    echo "- API端点: http://$SERVER_IP/api/bilibili/*"
else
    echo "❌ 回滚后服务可能存在问题"
    echo "请检查服务状态: ssh $SERVER_USER@$SERVER_IP 'pm2 logs cors-proxy'"
fi

echo "=== 代理服务器回滚完成 ==="