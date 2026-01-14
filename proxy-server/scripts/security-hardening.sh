#!/bin/bash

# 阿里云服务器安全加固脚本
# 用途: 配置基础安全设置，防止常见攻击

set -e

echo "=== 服务器安全加固开始 ==="

# 检查是否为root用户
if [ "$EUID" -ne 0 ]; then
    echo "请使用root权限运行此脚本"
    echo "使用: sudo $0"
    exit 1
fi

# 禁用root SSH登录
echo "配置SSH安全设置..."
cp /etc/ssh/sshd_config /etc/ssh/sshd_config.backup

# 修改SSH配置
sed -i 's/#PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
sed -i 's/#PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/#PubkeyAuthentication yes/PubkeyAuthentication yes/' /etc/ssh/sshd_config
sed -i 's/#Port 22/Port 22/' /etc/ssh/sshd_config

# 添加SSH安全配置
cat >> /etc/ssh/sshd_config << EOF

# 安全加固配置
Protocol 2
MaxAuthTries 3
ClientAliveInterval 300
ClientAliveCountMax 2
AllowUsers deploy
EOF

# 重启SSH服务
systemctl restart sshd

# 安装fail2ban防止暴力破解
echo "安装fail2ban..."
apt install -y fail2ban

# 配置fail2ban
cat > /etc/fail2ban/jail.local << EOF
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 3
backend = systemd

[sshd]
enabled = true
port = 22
filter = sshd
logpath = /var/log/auth.log
maxretry = 3

[nginx-http-auth]
enabled = true
filter = nginx-http-auth
port = http,https
logpath = /var/log/nginx/error.log

[nginx-limit-req]
enabled = true
filter = nginx-limit-req
port = http,https
logpath = /var/log/nginx/error.log
maxretry = 10
EOF

# 启动fail2ban
systemctl enable fail2ban
systemctl start fail2ban

# 配置自动安全更新
echo "配置自动安全更新..."
apt install -y unattended-upgrades

cat > /etc/apt/apt.conf.d/50unattended-upgrades << EOF
Unattended-Upgrade::Allowed-Origins {
    "\${distro_id}:\${distro_codename}-security";
    "\${distro_id}ESMApps:\${distro_codename}-apps-security";
    "\${distro_id}ESM:\${distro_codename}-infra-security";
};

Unattended-Upgrade::AutoFixInterruptedDpkg "true";
Unattended-Upgrade::MinimalSteps "true";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
Unattended-Upgrade::Automatic-Reboot "false";
EOF

cat > /etc/apt/apt.conf.d/20auto-upgrades << EOF
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF

# 配置系统监控
echo "配置系统监控..."
cat > /etc/cron.d/system-monitor << EOF
# 系统监控任务
*/5 * * * * root /opt/cors-proxy/scripts/health-check.sh
0 2 * * * root /opt/cors-proxy/scripts/log-cleanup.sh
EOF

# 设置文件权限
echo "设置安全文件权限..."
chmod 600 /etc/ssh/sshd_config
chmod 644 /etc/fail2ban/jail.local
chmod 644 /etc/cron.d/system-monitor

# 禁用不必要的服务
echo "禁用不必要的服务..."
systemctl disable --now apache2 2>/dev/null || true
systemctl disable --now sendmail 2>/dev/null || true
systemctl disable --now rpcbind 2>/dev/null || true

# 配置内核安全参数
echo "配置内核安全参数..."
cat >> /etc/sysctl.conf << EOF

# 安全加固参数
net.ipv4.conf.default.rp_filter = 1
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv4.conf.all.secure_redirects = 0
net.ipv4.conf.default.secure_redirects = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv6.conf.default.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.default.send_redirects = 0
net.ipv4.conf.all.accept_source_route = 0
net.ipv4.conf.default.accept_source_route = 0
net.ipv6.conf.all.accept_source_route = 0
net.ipv6.conf.default.accept_source_route = 0
net.ipv4.conf.all.log_martians = 1
net.ipv4.conf.default.log_martians = 1
net.ipv4.icmp_echo_ignore_broadcasts = 1
net.ipv4.icmp_ignore_bogus_error_responses = 1
net.ipv4.tcp_syncookies = 1
kernel.dmesg_restrict = 1
EOF

# 应用内核参数
sysctl -p

# 创建监控脚本
mkdir -p /opt/cors-proxy/scripts

cat > /opt/cors-proxy/scripts/health-check.sh << 'EOF'
#!/bin/bash

# 健康检查脚本
LOG_FILE="/var/log/cors-proxy/health-check.log"
DATE=$(date '+%Y-%m-%d %H:%M:%S')

# 检查代理服务器状态
if curl -f -s http://localhost:3001/health > /dev/null; then
    echo "[$DATE] 代理服务器运行正常" >> $LOG_FILE
else
    echo "[$DATE] 警告: 代理服务器无响应" >> $LOG_FILE
    # 尝试重启服务
    pm2 restart cors-proxy 2>/dev/null || true
fi

# 检查系统资源
MEMORY_USAGE=$(free | grep Mem | awk '{printf("%.1f", $3/$2 * 100.0)}')
DISK_USAGE=$(df / | tail -1 | awk '{print $5}' | sed 's/%//')

if (( $(echo "$MEMORY_USAGE > 80" | bc -l) )); then
    echo "[$DATE] 警告: 内存使用率过高 ${MEMORY_USAGE}%" >> $LOG_FILE
fi

if [ "$DISK_USAGE" -gt 80 ]; then
    echo "[$DATE] 警告: 磁盘使用率过高 ${DISK_USAGE}%" >> $LOG_FILE
fi
EOF

cat > /opt/cors-proxy/scripts/log-cleanup.sh << 'EOF'
#!/bin/bash

# 日志清理脚本
LOG_DIR="/var/log/cors-proxy"
NGINX_LOG_DIR="/var/log/nginx"

# 清理7天前的日志文件
find $LOG_DIR -name "*.log" -mtime +7 -delete 2>/dev/null || true
find $NGINX_LOG_DIR -name "*.log.*" -mtime +7 -delete 2>/dev/null || true

# 清理PM2日志
pm2 flush 2>/dev/null || true

echo "$(date '+%Y-%m-%d %H:%M:%S') 日志清理完成" >> $LOG_DIR/cleanup.log
EOF

# 设置脚本权限
chmod +x /opt/cors-proxy/scripts/*.sh
chown -R deploy:deploy /opt/cors-proxy/scripts

echo "=== 服务器安全加固完成 ==="
echo ""
echo "安全配置摘要:"
echo "- SSH root登录已禁用"
echo "- SSH密码认证已禁用"
echo "- fail2ban已安装并配置"
echo "- 自动安全更新已启用"
echo "- 系统监控脚本已配置"
echo "- 内核安全参数已优化"
echo ""
echo "重要提醒:"
echo "1. 确保deploy用户的SSH密钥已正确配置"
echo "2. 测试SSH连接后再断开当前会话"
echo "3. 定期检查 /var/log/cors-proxy/health-check.log"
echo "4. 监控fail2ban状态: fail2ban-client status"
EOF