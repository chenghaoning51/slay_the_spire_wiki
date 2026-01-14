#!/bin/bash

# 服务器环境准备脚本
# 用于在阿里云服务器上准备Node.js代理服务器运行环境

set -e  # 遇到错误立即退出

echo "🚀 开始准备服务器环境..."

# 检查是否为root用户
if [[ $EUID -eq 0 ]]; then
   echo "❌ 请不要使用root用户运行此脚本"
   exit 1
fi

# 更新系统包
echo "📦 更新系统包..."
sudo apt update && sudo apt upgrade -y

# 安装必要的系统工具
echo "🔧 安装系统工具..."
sudo apt install -y curl wget git unzip build-essential

# 检查Node.js是否已安装
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo "✅ Node.js已安装: $NODE_VERSION"
    
    # 检查版本是否符合要求 (>=18.0.0)
    MAJOR_VERSION=$(echo $NODE_VERSION | cut -d'.' -f1 | sed 's/v//')
    if [ "$MAJOR_VERSION" -lt 18 ]; then
        echo "⚠️  Node.js版本过低，需要升级到18.x"
        INSTALL_NODE=true
    else
        INSTALL_NODE=false
    fi
else
    echo "📥 Node.js未安装，准备安装..."
    INSTALL_NODE=true
fi

# 安装或升级Node.js 18.x LTS
if [ "$INSTALL_NODE" = true ]; then
    echo "📥 安装Node.js 18.x LTS..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
    
    # 验证安装
    echo "✅ Node.js安装完成: $(node --version)"
    echo "✅ npm版本: $(npm --version)"
fi

# 检查PM2是否已安装
if command -v pm2 &> /dev/null; then
    echo "✅ PM2已安装: $(pm2 --version)"
else
    echo "📥 安装PM2进程管理器..."
    sudo npm install -g pm2
    echo "✅ PM2安装完成: $(pm2 --version)"
fi

# 配置PM2开机自启
echo "⚙️  配置PM2开机自启..."
pm2 startup | grep -E '^sudo' | bash || true

# 创建应用目录
APP_DIR="/home/$(whoami)/cors-proxy-server"
echo "📁 创建应用目录: $APP_DIR"
mkdir -p "$APP_DIR"
mkdir -p "$APP_DIR/logs"

# 配置防火墙 (如果使用ufw)
if command -v ufw &> /dev/null; then
    echo "🔥 配置防火墙规则..."
    sudo ufw allow 22/tcp    # SSH
    sudo ufw allow 3001/tcp  # 代理服务器端口
    sudo ufw allow 80/tcp    # HTTP (如果需要)
    sudo ufw allow 443/tcp   # HTTPS (如果需要)
    
    # 启用防火墙 (谨慎操作)
    echo "⚠️  防火墙规则已配置，但未自动启用"
    echo "   如需启用，请手动运行: sudo ufw enable"
fi

# 创建系统用户 (可选)
if ! id "corsapp" &>/dev/null; then
    echo "👤 创建系统用户 corsapp..."
    sudo useradd -r -s /bin/false corsapp || true
fi

# 设置目录权限
echo "🔐 设置目录权限..."
sudo chown -R "$(whoami):$(whoami)" "$APP_DIR"
chmod 755 "$APP_DIR"

# 检查系统资源
echo "💻 系统资源检查:"
echo "   CPU核心数: $(nproc)"
echo "   内存总量: $(free -h | awk '/^Mem:/ {print $2}')"
echo "   磁盘空间: $(df -h / | awk 'NR==2 {print $4}' | head -1) 可用"

# 检查网络连接
echo "🌐 检查网络连接..."
if curl -s --connect-timeout 5 https://api.bilibili.com > /dev/null; then
    echo "✅ B站API连接正常"
else
    echo "⚠️  无法连接到B站API，请检查网络设置"
fi

echo ""
echo "🎉 服务器环境准备完成！"
echo ""
echo "📋 下一步操作:"
echo "   1. 上传代码到: $APP_DIR"
echo "   2. 运行部署脚本: ./scripts/deploy.sh"
echo "   3. 启动服务: ./scripts/start.sh"
echo ""
echo "📝 重要提醒:"
echo "   - 请确保配置正确的环境变量"
echo "   - 建议启用防火墙: sudo ufw enable"
echo "   - 定期更新系统和依赖包"