#!/bin/bash

# 前端应用部署脚本
# 用途: 部署前端应用到阿里云服务器

set -e

# 配置变量
SERVER_IP="115.29.208.35"
SERVER_USER="deploy"
FRONTEND_PATH="/opt/cors-proxy/public"
NGINX_CONFIG="/etc/nginx/sites-available/cors-proxy"

echo "=== 前端应用部署开始 ==="

# 检查构建文件
if [ ! -d "dist" ]; then
    echo "错误: 找不到构建目录 dist/"
    echo "请先运行构建脚本: ./scripts/build-production.sh"
    exit 1
fi

if [ ! -f "dist/index.html" ]; then
    echo "错误: 找不到 dist/index.html"
    echo "请确保构建成功完成"
    exit 1
fi

# 检查SSH连接
echo "测试SSH连接..."
if ! ssh -o ConnectTimeout=10 $SERVER_USER@$SERVER_IP "echo 'SSH连接成功'" > /dev/null; then
    echo "错误: 无法连接到服务器 $SERVER_USER@$SERVER_IP"
    exit 1
fi

# 创建部署包
echo "创建前端部署包..."
PACKAGE_NAME="frontend-deploy-$(date +%Y%m%d-%H%M%S).tar.gz"
cd dist
tar -czf ../$PACKAGE_NAME .
cd ..

echo "部署包已创建: $PACKAGE_NAME ($(du -sh $PACKAGE_NAME | cut -f1))"

# 上传部署包
echo "上传前端文件到服务器..."
scp $PACKAGE_NAME $SERVER_USER@$SERVER_IP:/tmp/

# 在服务器上执行部署
echo "在服务器上部署前端应用..."
ssh $SERVER_USER@$SERVER_IP << EOF
set -e

echo "=== 服务器端前端部署开始 ==="

# 创建前端目录
echo "创建前端目录..."
sudo mkdir -p $FRONTEND_PATH
sudo chown -R $USER:$USER $FRONTEND_PATH

# 备份现有前端文件
if [ -d "$FRONTEND_PATH" ] && [ "\$(ls -A $FRONTEND_PATH)" ]; then
    echo "备份现有前端文件..."
    sudo cp -r $FRONTEND_PATH $FRONTEND_PATH.backup.\$(date +%Y%m%d-%H%M%S) 2>/dev/null || true
fi

# 解压新的前端文件
echo "解压前端文件..."
cd $FRONTEND_PATH
sudo tar -xzf /tmp/$PACKAGE_NAME
sudo chown -R $USER:$USER $FRONTEND_PATH

# 设置文件权限
sudo find $FRONTEND_PATH -type f -exec chmod 644 {} \;
sudo find $FRONTEND_PATH -type d -exec chmod 755 {} \;

# 验证关键文件
if [ -f "$FRONTEND_PATH/index.html" ]; then
    echo "✅ index.html 部署成功"
else
    echo "❌ index.html 部署失败"
    exit 1
fi

# 配置Nginx
echo "配置Nginx..."
sudo tee $NGINX_CONFIG > /dev/null << 'NGINXEOF'
server {
    listen 80;
    server_name 115.29.208.35;

    # 前端应用
    location / {
        root /opt/cors-proxy/public;
        try_files \$uri \$uri/ /index.html;
        
        # 安全头
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header X-XSS-Protection "1; mode=block" always;
        
        # 缓存静态资源
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
            add_header X-Frame-Options "SAMEORIGIN" always;
            add_header X-Content-Type-Options "nosniff" always;
        }
        
        # HTML文件不缓存
        location ~* \.html$ {
            expires -1;
            add_header Cache-Control "no-cache, no-store, must-revalidate";
            add_header Pragma "no-cache";
            add_header X-Frame-Options "SAMEORIGIN" always;
            add_header X-Content-Type-Options "nosniff" always;
        }
    }

    # API代理
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_connect_timeout 30s;
        proxy_send_timeout 30s;
        proxy_read_timeout 30s;
        
        # CORS头（备用，主要由Node.js处理）
        add_header Access-Control-Allow-Origin "*" always;
        add_header Access-Control-Allow-Methods "GET, POST, OPTIONS" always;
        add_header Access-Control-Allow-Headers "Content-Type, Authorization, X-Requested-With" always;
    }

    # 健康检查端点
    location /health {
        proxy_pass http://localhost:3001/health;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_connect_timeout 5s;
        proxy_send_timeout 5s;
        proxy_read_timeout 5s;
        access_log off;
    }

    # 错误页面
    error_page 404 /index.html;
    error_page 500 502 503 504 /50x.html;
    location = /50x.html {
        root /opt/cors-proxy/public;
    }

    # 日志配置
    access_log /var/log/nginx/cors-proxy-access.log;
    error_log /var/log/nginx/cors-proxy-error.log;
}
NGINXEOF

# 测试Nginx配置
echo "测试Nginx配置..."
if sudo nginx -t; then
    echo "✅ Nginx配置验证通过"
else
    echo "❌ Nginx配置验证失败"
    exit 1
fi

# 重启Nginx
echo "重启Nginx..."
sudo systemctl restart nginx

# 检查Nginx状态
if sudo systemctl is-active --quiet nginx; then
    echo "✅ Nginx重启成功"
else
    echo "❌ Nginx重启失败"
    sudo systemctl status nginx
    exit 1
fi

# 清理部署包
rm -f /tmp/$PACKAGE_NAME

echo "=== 服务器端前端部署完成 ==="
EOF

# 清理本地部署包
rm -f $PACKAGE_NAME

# 验证部署
echo "验证前端部署..."
sleep 3

# 测试前端页面
echo "测试前端页面..."
if curl -f -s http://$SERVER_IP/ > /dev/null; then
    echo "✅ 前端页面访问正常"
else
    echo "❌ 前端页面访问失败"
fi

# 测试API代理
echo "测试API代理..."
if curl -f -s "http://$SERVER_IP/api/bilibili/search?keyword=test" > /dev/null; then
    echo "✅ API代理正常"
else
    echo "⚠️  API代理可能有问题"
fi

# 测试健康检查
echo "测试健康检查..."
if curl -f -s http://$SERVER_IP/health > /dev/null; then
    echo "✅ 健康检查正常"
else
    echo "⚠️  健康检查可能有问题"
fi

echo ""
echo "✅ 前端应用部署完成！"
echo ""
echo "访问信息:"
echo "- 前端应用: http://$SERVER_IP/"
echo "- API端点: http://$SERVER_IP/api/bilibili/*"
echo "- 健康检查: http://$SERVER_IP/health"
echo ""
echo "管理命令:"
echo "- 查看Nginx状态: ssh $SERVER_USER@$SERVER_IP 'sudo systemctl status nginx'"
echo "- 查看Nginx日志: ssh $SERVER_USER@$SERVER_IP 'sudo tail -f /var/log/nginx/cors-proxy-access.log'"
echo "- 重启Nginx: ssh $SERVER_USER@$SERVER_IP 'sudo systemctl restart nginx'"
echo ""
echo "测试建议:"
echo "1. 在浏览器中访问 http://$SERVER_IP/"
echo "2. 测试搜索功能是否正常"
echo "3. 检查浏览器控制台是否有错误"
echo "4. 验证API调用是否使用真实数据"

echo "=== 前端应用部署完成 ==="