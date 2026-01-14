# 完整部署指南

本指南详细说明如何将杀戮尖塔指南应用部署到阿里云服务器，包括代理服务器和前端应用的完整部署流程。

## 部署概览

### 架构图
```
用户浏览器 → 阿里云服务器(115.29.208.35) → B站API
             ├── Nginx (端口80) - 前端应用
             └── Node.js (端口3001) - 代理服务器
```

### 部署组件
1. **代理服务器**: Node.js + Express + PM2
2. **前端应用**: React + TypeScript + Vite
3. **反向代理**: Nginx
4. **进程管理**: PM2
5. **安全防护**: UFW防火墙 + fail2ban

## 前置条件

### 本地环境
- Node.js 18.x 或更高版本
- npm 或 yarn
- Git
- SSH客户端

### 服务器环境
- 阿里云ECS实例
- Ubuntu 20.04 LTS 或更高版本
- 公网IP: 115.29.208.35
- SSH访问权限

## 第一阶段: 服务器环境配置

### 1.1 连接到服务器

```bash
# 使用SSH连接（替换为你的密钥文件路径）
ssh -i /path/to/your/key.pem root@115.29.208.35

# 或使用密码登录
ssh root@115.29.208.35
```

### 1.2 运行环境配置脚本

```bash
# 上传配置脚本到服务器
scp proxy-server/scripts/server-setup.sh root@115.29.208.35:/tmp/

# 在服务器上运行配置脚本
ssh root@115.29.208.35
chmod +x /tmp/server-setup.sh
sudo /tmp/server-setup.sh
```

配置脚本将自动完成：
- 系统更新和基础工具安装
- Node.js 18.x LTS 安装
- PM2 进程管理器安装
- 防火墙配置（开放端口 22, 80, 443, 3001）
- Nginx 安装和基础配置
- 系统优化和安全设置

### 1.3 运行安全加固脚本

```bash
# 上传安全脚本
scp proxy-server/scripts/security-hardening.sh root@115.29.208.35:/tmp/

# 运行安全加固
ssh root@115.29.208.35
chmod +x /tmp/security-hardening.sh
sudo /tmp/security-hardening.sh
```

安全加固包括：
- SSH 安全配置（禁用root登录，密钥认证）
- fail2ban 防暴力破解
- 自动安全更新
- 系统监控脚本
- 内核安全参数优化

### 1.4 配置部署用户

```bash
# 切换到deploy用户
su - deploy

# 配置SSH密钥（将你的公钥添加到authorized_keys）
mkdir -p ~/.ssh
chmod 700 ~/.ssh
echo "your-public-key-here" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys

# 测试SSH连接（在本地终端）
ssh deploy@115.29.208.35
```

## 第二阶段: 代理服务器部署

### 2.1 自动部署（推荐）

```bash
# 在本地项目目录运行部署脚本
chmod +x proxy-server/scripts/deploy-proxy.sh
./proxy-server/scripts/deploy-proxy.sh
```

### 2.2 手动部署

如果自动部署失败，可以手动执行：

```bash
# 1. 上传代码
tar -czf cors-proxy.tar.gz proxy-server/
scp cors-proxy.tar.gz deploy@115.29.208.35:/opt/cors-proxy/

# 2. 在服务器上解压和配置
ssh deploy@115.29.208.35
cd /opt/cors-proxy
tar -xzf cors-proxy.tar.gz --strip-components=1
npm install --production

# 3. 配置环境变量
cp .env.production.example .env.production
vim .env.production  # 根据需要修改配置

# 4. 启动服务
pm2 start ecosystem.config.js --env production
pm2 save
```

### 2.3 验证代理服务器

```bash
# 检查服务状态
ssh deploy@115.29.208.35 "pm2 status"

# 测试健康检查
curl http://115.29.208.35:3001/health

# 测试API代理
curl "http://115.29.208.35:3001/api/bilibili/search?keyword=test"
```

## 第三阶段: 前端应用部署

### 3.1 构建生产版本

```bash
# 在本地项目根目录运行
chmod +x scripts/build-production.sh
./scripts/build-production.sh
```

构建脚本将：
- 创建生产环境配置
- 安装依赖
- 运行类型检查和测试
- 构建生产版本
- 创建部署包

### 3.2 部署到服务器

```bash
# 运行前端部署脚本
chmod +x scripts/deploy-frontend.sh
./scripts/deploy-frontend.sh
```

### 3.3 部署到CDN（可选）

如果要使用CDN部署：

```bash
# 部署到阿里云OSS
chmod +x scripts/deploy-to-cdn.sh
./scripts/deploy-to-cdn.sh oss

# 部署到AWS S3
./scripts/deploy-to-cdn.sh s3
```

### 3.4 验证前端部署

```bash
# 测试前端页面
curl -I http://115.29.208.35/

# 测试API代理
curl "http://115.29.208.35/api/bilibili/search?keyword=test"

# 在浏览器中访问
# http://115.29.208.35/
```

## 第四阶段: 最终验证和测试

### 4.1 功能测试

1. **前端应用测试**
   - 访问 http://115.29.208.35/
   - 测试搜索功能
   - 检查UP主页面
   - 验证视频详情页面

2. **API测试**
   - 搜索API: `curl "http://115.29.208.35/api/bilibili/search?keyword=杀戮尖塔"`
   - UP主API: `curl "http://115.29.208.35/api/bilibili/space?mid=123456"`
   - 视频API: `curl "http://115.29.208.35/api/bilibili/video?bvid=BV1xx411c7mD"`

3. **CORS测试**
   ```bash
   curl -H "Origin: http://localhost:5173" \
        -H "Access-Control-Request-Method: GET" \
        -H "Access-Control-Request-Headers: Content-Type" \
        -X OPTIONS \
        http://115.29.208.35/api/bilibili/search
   ```

### 4.2 性能测试

```bash
# 并发测试
ab -n 100 -c 10 http://115.29.208.35/api/bilibili/search?keyword=test

# 响应时间测试
curl -w "@curl-format.txt" -o /dev/null -s http://115.29.208.35/
```

### 4.3 监控检查

```bash
# 检查服务状态
ssh deploy@115.29.208.35 "pm2 monit"

# 检查系统资源
ssh deploy@115.29.208.35 "htop"

# 检查日志
ssh deploy@115.29.208.35 "tail -f /var/log/cors-proxy/app.log"
```

## 日常维护

### 更新代码

```bash
# 快速更新代码
./proxy-server/scripts/update-service.sh code

# 仅更新配置
./proxy-server/scripts/update-service.sh config

# 仅重启服务
./proxy-server/scripts/update-service.sh restart
```

### 回滚版本

```bash
# 如果部署出现问题，可以快速回滚
./proxy-server/scripts/rollback.sh
```

### 日志管理

```bash
# 查看应用日志
ssh deploy@115.29.208.35 "pm2 logs cors-proxy"

# 查看Nginx日志
ssh deploy@115.29.208.35 "sudo tail -f /var/log/nginx/cors-proxy-access.log"

# 查看系统日志
ssh deploy@115.29.208.35 "sudo journalctl -u nginx -f"
```

### 性能监控

```bash
# PM2监控
ssh deploy@115.29.208.35 "pm2 monit"

# 系统资源监控
ssh deploy@115.29.208.35 "htop"

# 网络连接监控
ssh deploy@115.29.208.35 "netstat -an | grep :3001"
```

## 故障排除

### 常见问题

1. **代理服务器无法启动**
   ```bash
   # 检查端口占用
   ssh deploy@115.29.208.35 "netstat -tlnp | grep :3001"
   
   # 检查PM2日志
   ssh deploy@115.29.208.35 "pm2 logs cors-proxy"
   
   # 检查配置文件
   ssh deploy@115.29.208.35 "cd /opt/cors-proxy && node -c server.js"
   ```

2. **前端页面无法访问**
   ```bash
   # 检查Nginx状态
   ssh deploy@115.29.208.35 "sudo systemctl status nginx"
   
   # 检查Nginx配置
   ssh deploy@115.29.208.35 "sudo nginx -t"
   
   # 检查文件权限
   ssh deploy@115.29.208.35 "ls -la /opt/cors-proxy/public/"
   ```

3. **CORS错误**
   ```bash
   # 检查CORS配置
   ssh deploy@115.29.208.35 "grep CORS /opt/cors-proxy/.env.production"
   
   # 检查Nginx CORS配置
   ssh deploy@115.29.208.35 "sudo grep -A 5 'Access-Control' /etc/nginx/sites-available/cors-proxy"
   ```

4. **API请求失败**
   ```bash
   # 测试B站API连通性
   ssh deploy@115.29.208.35 "curl -I https://api.bilibili.com"
   
   # 检查代理日志
   ssh deploy@115.29.208.35 "pm2 logs cors-proxy | grep ERROR"
   ```

### 紧急恢复

```bash
# 快速重启所有服务
ssh deploy@115.29.208.35 "sudo systemctl restart nginx && pm2 restart all"

# 回滚到上一个版本
./proxy-server/scripts/rollback.sh

# 切换到Mock模式（紧急情况）
# 修改前端环境变量
echo "VITE_USE_MOCK_API=true" > .env.production
./scripts/build-production.sh
./scripts/deploy-frontend.sh
```

## 安全注意事项

1. **定期更新**
   - 系统安全更新（已配置自动更新）
   - Node.js和npm包更新
   - 监控安全漏洞通告

2. **访问控制**
   - 定期检查防火墙规则
   - 监控SSH登录日志
   - 检查fail2ban状态

3. **备份策略**
   - 定期备份配置文件
   - 备份应用代码
   - 测试恢复流程

4. **监控告警**
   - 配置服务异常告警
   - 监控系统资源使用
   - 设置日志异常检测

## 联系信息

如有部署问题，请参考：
- 项目文档: README.md
- 故障排除: DEBUGGING-GUIDE.md
- 性能优化: PERFORMANCE-OPTIMIZATIONS.md

---

## 部署检查清单

### 服务器环境 ✓
- [ ] SSH连接正常
- [ ] Node.js 18.x 已安装
- [ ] PM2 已安装并配置
- [ ] 防火墙已配置
- [ ] Nginx 已安装
- [ ] 安全加固已完成

### 代理服务器 ✓
- [ ] 代码已上传
- [ ] 依赖已安装
- [ ] 环境变量已配置
- [ ] PM2服务已启动
- [ ] 健康检查通过
- [ ] API端点正常

### 前端应用 ✓
- [ ] 生产版本已构建
- [ ] 文件已上传到服务器
- [ ] Nginx配置已更新
- [ ] 前端页面可访问
- [ ] API代理正常
- [ ] CORS配置正确

### 最终验证 ✓
- [ ] 完整功能测试通过
- [ ] 性能测试正常
- [ ] 监控系统正常
- [ ] 日志记录正常
- [ ] 安全检查通过

部署完成！🎉