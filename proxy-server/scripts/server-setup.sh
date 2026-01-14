#!/bin/bash

# 阿里云服务器环境配置脚本
# 服务器IP: 115.29.208.35
# 用途: 安装Node.js 18.x, PM2, 配置防火墙和安全设置

set -e

echo "=== 阿里云服务器环境配置开始 ==="

# 检查是否为root用户
if [ "$EUID" -ne 0 ]; then
    echo "请使用root权限运行此脚本"
    echo "使用: sudo $0"
    exit 1
fi

# 更新系统包
echo "更新系统包..."
apt update && apt upgrade -y

# 安装基础工具
echo "安装基础工具..."
apt install -y curl wget git vim htop ufw

# 安装Node.js 18.x LTS
echo "安装Node.js 18.x LTS..."
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs

# 验证Node.js安装
echo "验证Node.js安装..."
node_version=$(node --version)
npm_version=$(npm --version)
echo "Node.js版本: $node_version"
echo "NPM版本: $npm_version"

# 全局安装PM2
echo "安装PM2进程管理器..."
npm install -g pm2

# 配置PM2开机自启
echo "配置PM2开机自启..."
pm2 startup systemd -u $USER --hp $HOME

# 配置防火墙
echo "配置防火墙..."
ufw --force enable

# 允许SSH (端口22)
ufw allow 22/tcp

# 允许HTTP (端口80)
ufw allow 80/tcp

# 允许HTTPS (端口443)
ufw allow 443/tcp

# 允许代理服务器端口 (端口3001)
ufw allow 3001/tcp

# 显示防火墙状态
ufw status verbose

# 创建应用目录
echo "创建应用目录..."
mkdir -p /opt/cors-proxy
chown -R $USER:$USER /opt/cors-proxy

# 创建日志目录
mkdir -p /var/log/cors-proxy
chown -R $USER:$USER /var/log/cors-proxy

# 配置系统限制
echo "配置系统限制..."
cat >> /etc/security/limits.conf << EOF
# CORS代理服务器限制配置
$USER soft nofile 65536
$USER hard nofile 65536
$USER soft nproc 32768
$USER hard nproc 32768
EOF

# 配置内核参数
echo "配置内核参数..."
cat >> /etc/sysctl.conf << EOF
# CORS代理服务器网络优化
net.core.somaxconn = 65535
net.ipv4.tcp_max_syn_backlog = 65535
net.ipv4.tcp_fin_timeout = 30
net.ipv4.tcp_keepalive_time = 1200
net.ipv4.tcp_max_tw_buckets = 5000
EOF

# 应用内核参数
sysctl -p

# 安装Nginx (可选，用于反向代理)
echo "安装Nginx..."
apt install -y nginx

# 启用Nginx
systemctl enable nginx
systemctl start nginx

# 创建Nginx配置
cat > /etc/nginx/sites-available/cors-proxy << 'EOF'
server {
    listen 80;
    server_name 115.29.208.35;

    # 代理到Node.js应用
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_connect_timeout 30s;
        proxy_send_timeout 30s;
        proxy_read_timeout 30s;
    }

    # 健康检查端点
    location /health {
        proxy_pass http://localhost:3001/health;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_connect_timeout 5s;
        proxy_send_timeout 5s;
        proxy_read_timeout 5s;
    }

    # 静态文件服务 (如果需要)
    location / {
        root /opt/cors-proxy/public;
        try_files $uri $uri/ =404;
    }
}
EOF

# 启用站点配置
ln -sf /etc/nginx/sites-available/cors-proxy /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# 测试Nginx配置
nginx -t

# 重启Nginx
systemctl restart nginx

# 创建部署用户 (如果不存在)
if ! id "deploy" &>/dev/null; then
    echo "创建部署用户..."
    useradd -m -s /bin/bash deploy
    usermod -aG sudo deploy
    
    # 配置SSH密钥 (需要手动添加公钥)
    mkdir -p /home/deploy/.ssh
    chmod 700 /home/deploy/.ssh
    touch /home/deploy/.ssh/authorized_keys
    chmod 600 /home/deploy/.ssh/authorized_keys
    chown -R deploy:deploy /home/deploy/.ssh
    
    echo "请将SSH公钥添加到 /home/deploy/.ssh/authorized_keys"
fi

# 安装监控工具
echo "安装监控工具..."
npm install -g pm2-logrotate
pm2 install pm2-server-monit

# 配置日志轮转
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 30
pm2 set pm2-logrotate:compress true

echo "=== 服务器环境配置完成 ==="
echo ""
echo "配置摘要:"
echo "- Node.js版本: $node_version"
echo "- NPM版本: $npm_version"
echo "- PM2已安装并配置开机自启"
echo "- 防火墙已启用，开放端口: 22, 80, 443, 3001"
echo "- Nginx已安装并配置反向代理"
echo "- 应用目录: /opt/cors-proxy"
echo "- 日志目录: /var/log/cors-proxy"
echo ""
echo "下一步:"
echo "1. 将SSH公钥添加到 /home/deploy/.ssh/authorized_keys"
echo "2. 使用deploy用户部署应用代码"
echo "3. 配置环境变量"
echo "4. 启动代理服务器"