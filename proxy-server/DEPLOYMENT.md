# 阿里云服务器部署指南

## 服务器信息

- **服务器IP**: 115.29.208.35
- **操作系统**: Ubuntu 20.04 LTS
- **Node.js版本**: 18.x LTS
- **进程管理**: PM2
- **反向代理**: Nginx

## 部署步骤

### 第一步: 服务器环境配置

#### 1.1 连接到服务器

```bash
# 使用SSH连接到阿里云服务器
ssh root@115.29.208.35

# 或使用密钥文件
ssh -i /path/to/your/key.pem root@115.29.208.35
```

#### 1.2 运行环境配置脚本

```bash
# 下载或上传配置脚本到服务器
wget https://your-repo/proxy-server/scripts/server-setup.sh
# 或使用scp上传
scp proxy-server/scripts/server-setup.sh root@115.29.208.35:/tmp/

# 给脚本执行权限
chmod +x /tmp/server-setup.sh

# 运行配置脚本
sudo /tmp/server-setup.sh
```

#### 1.3 运行安全加固脚本

```bash
# 下载或上传安全脚本
scp proxy-server/scripts/security-hardening.sh root@115.29.208.35:/tmp/

# 给脚本执行权限
chmod +x /tmp/security-hardening.sh

# 运行安全加固脚本
sudo /tmp/security-hardening.sh
```

#### 1.4 配置SSH密钥

```bash
# 切换到deploy用户
su - deploy

# 创建SSH密钥目录（如果不存在）
mkdir -p ~/.ssh
chmod 700 ~/.ssh

# 添加你的公钥到authorized_keys
echo "your-public-key-here" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys

# 测试SSH连接
# 在本地终端测试: ssh deploy@115.29.208.35
```

### 第二步: 部署代理服务器

#### 2.1 上传代码到服务器

```bash
# 方法1: 使用git克隆
ssh deploy@115.29.208.35
cd /opt/cors-proxy
git clone https://your-repo.git .

# 方法2: 使用scp上传
# 在本地项目目录执行
tar -czf cors-proxy.tar.gz proxy-server/
scp cors-proxy.tar.gz deploy@115.29.208.35:/opt/cors-proxy/
ssh deploy@115.29.208.35
cd /opt/cors-proxy
tar -xzf cors-proxy.tar.gz --strip-components=1
rm cors-proxy.tar.gz
```

#### 2.2 安装依赖

```bash
# 在服务器上执行
cd /opt/cors-proxy
npm install --production
```

#### 2.3 配置环境变量

```bash
# 创建生产环境配置文件
cp .env.example .env.production

# 编辑配置文件
vim .env.production
```

生产环境配置示例:
```bash
# 服务器配置
NODE_ENV=production
PORT=3001
HOST=0.0.0.0

# CORS配置
CORS_ORIGINS=https://your-frontend-domain.com,http://115.29.208.35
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
```

#### 2.4 使用PM2启动服务

```bash
# 启动代理服务器
pm2 start ecosystem.config.js --env production

# 保存PM2配置
pm2 save

# 查看服务状态
pm2 status

# 查看日志
pm2 logs cors-proxy
```

#### 2.5 配置Nginx反向代理

Nginx配置已在环境配置脚本中自动创建，位于 `/etc/nginx/sites-available/cors-proxy`

```bash
# 测试Nginx配置
sudo nginx -t

# 重启Nginx
sudo systemctl restart nginx

# 检查Nginx状态
sudo systemctl status nginx
```

### 第三步: 部署前端应用

#### 3.1 构建生产版本

在本地开发环境执行:

```bash
# 配置生产环境变量
echo "VITE_USE_MOCK_API=false" > .env.production
echo "VITE_API_PROXY_URL=http://115.29.208.35" >> .env.production

# 构建生产版本
npm run build
```

#### 3.2 部署前端文件

```bash
# 方法1: 上传到服务器
scp -r dist/ deploy@115.29.208.35:/opt/cors-proxy/public/

# 方法2: 部署到CDN (推荐)
# 将dist/目录内容上传到阿里云OSS或其他CDN服务
```

#### 3.3 配置前端服务

如果部署到服务器，需要配置Nginx服务前端文件:

```bash
# 编辑Nginx配置
sudo vim /etc/nginx/sites-available/cors-proxy
```

添加前端文件服务配置:
```nginx
server {
    listen 80;
    server_name 115.29.208.35;

    # 前端应用
    location / {
        root /opt/cors-proxy/public;
        try_files $uri $uri/ /index.html;
        
        # 缓存静态资源
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # API代理 (保持原有配置)
    location /api/ {
        proxy_pass http://localhost:3001;
        # ... 其他代理配置
    }
}
```

重启Nginx:
```bash
sudo nginx -t
sudo systemctl restart nginx
```

## 验证部署

### 1. 检查服务状态

```bash
# 检查PM2服务
pm2 status

# 检查Nginx状态
sudo systemctl status nginx

# 检查防火墙状态
sudo ufw status

# 检查端口监听
netstat -tlnp | grep :3001
netstat -tlnp | grep :80
```

### 2. 测试API端点

```bash
# 测试健康检查
curl http://115.29.208.35/health

# 测试代理API
curl "http://115.29.208.35/api/bilibili/search?keyword=test"

# 测试CORS
curl -H "Origin: https://your-frontend-domain.com" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: Content-Type" \
     -X OPTIONS \
     http://115.29.208.35/api/bilibili/search
```

### 3. 测试前端应用

在浏览器中访问:
- http://115.29.208.35 (如果部署到服务器)
- 或你的CDN域名

检查浏览器控制台确认:
- API请求正常
- 没有CORS错误
- 数据加载正常

## 监控和维护

### 日志查看

```bash
# PM2日志
pm2 logs cors-proxy

# Nginx访问日志
sudo tail -f /var/log/nginx/access.log

# Nginx错误日志
sudo tail -f /var/log/nginx/error.log

# 应用日志
tail -f /var/log/cors-proxy/app.log

# 健康检查日志
tail -f /var/log/cors-proxy/health-check.log
```

### 性能监控

```bash
# PM2监控
pm2 monit

# 系统资源
htop
df -h
free -h

# 网络连接
netstat -an | grep :3001
```

### 服务管理

```bash
# 重启代理服务器
pm2 restart cors-proxy

# 重启Nginx
sudo systemctl restart nginx

# 查看fail2ban状态
sudo fail2ban-client status

# 更新代码
cd /opt/cors-proxy
git pull
npm install --production
pm2 restart cors-proxy
```

## 故障排除

### 常见问题

1. **服务无法启动**
   - 检查端口是否被占用: `netstat -tlnp | grep :3001`
   - 检查PM2日志: `pm2 logs cors-proxy`
   - 检查配置文件语法: `node -c server.js`

2. **CORS错误**
   - 检查CORS_ORIGINS环境变量配置
   - 确认前端域名在允许列表中
   - 查看Nginx错误日志

3. **API请求失败**
   - 检查B站API连通性: `curl https://api.bilibili.com`
   - 检查代理服务器日志
   - 验证请求参数格式

4. **性能问题**
   - 检查系统资源使用情况
   - 调整PM2集群模式
   - 优化Nginx配置

### 紧急恢复

```bash
# 快速重启所有服务
sudo systemctl restart nginx
pm2 restart all

# 回滚到上一个版本
cd /opt/cors-proxy
git checkout HEAD~1
npm install --production
pm2 restart cors-proxy

# 切换到Mock模式 (紧急情况)
# 修改前端环境变量并重新部署
echo "VITE_USE_MOCK_API=true" > .env.production
```

## 安全注意事项

1. **定期更新**
   - 系统安全更新已配置自动安装
   - 定期更新Node.js和npm包
   - 监控安全漏洞通告

2. **访问控制**
   - 只允许必要的端口访问
   - 使用SSH密钥而非密码
   - 定期检查fail2ban日志

3. **备份策略**
   - 定期备份配置文件
   - 备份应用代码和数据
   - 测试恢复流程

4. **监控告警**
   - 配置服务异常告警
   - 监控系统资源使用
   - 设置日志异常检测

## 联系信息

如有部署问题，请联系:
- 技术支持: [your-email@example.com]
- 文档更新: [github-repo-url]