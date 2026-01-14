# 运维操作指南

本文档提供CORS代理服务器的日常运维操作指南。

## 🚀 快速操作

### 服务管理

```bash
# 启动服务
./scripts/start.sh

# 停止服务
./scripts/stop.sh

# 重启服务
pm2 restart cors-proxy-server

# 查看状态
pm2 status
```

### 日志查看

```bash
# 实时日志
pm2 logs cors-proxy-server

# 错误日志
pm2 logs cors-proxy-server --err

# 最近100行日志
pm2 logs cors-proxy-server --lines 100
```

### 健康检查

```bash
# 基本健康检查
curl http://localhost:3001/health

# 详细健康信息
curl http://localhost:3001/health | jq

# API功能测试
curl "http://localhost:3001/api/bilibili/search?keyword=test"
```

## 📊 监控指标

### 关键指标

1. **服务状态**: 服务是否在线
2. **响应时间**: API请求响应时间
3. **错误率**: 4xx/5xx错误比例
4. **内存使用**: 进程内存占用
5. **CPU使用**: 进程CPU占用
6. **请求频率**: 每分钟请求数

### 监控命令

```bash
# 实时监控
pm2 monit

# 系统资源
htop
free -h
df -h

# 网络连接
netstat -tlnp | grep 3001

# 进程信息
ps aux | grep node
```

## 🔧 常用维护操作

### 更新部署

```bash
# 1. 备份当前版本
./scripts/deploy.sh  # 自动备份

# 2. 或手动备份
tar -czf backup_$(date +%Y%m%d_%H%M%S).tar.gz .

# 3. 更新代码
git pull origin main

# 4. 重新部署
./scripts/deploy.sh
```

### 配置更新

```bash
# 1. 编辑配置
nano .env

# 2. 验证配置
node -e "require('./config/index.js')"

# 3. 重启服务
pm2 restart cors-proxy-server
```

### 日志清理

```bash
# 清理PM2日志
pm2 flush

# 清理应用日志 (保留7天)
find logs/ -name "*.log" -type f -mtime +7 -delete

# 清理备份文件 (保留30天)
find ~/backups/ -name "*.tar.gz" -mtime +30 -delete
```

### 性能优化

```bash
# 查看内存使用
pm2 show cors-proxy-server | grep memory

# 重启释放内存
pm2 restart cors-proxy-server

# 调整PM2配置 (如需要)
nano ecosystem.config.js
pm2 restart cors-proxy-server
```

## 🚨 告警处理

### 服务离线告警

**检查步骤**:
1. 确认服务状态: `pm2 status`
2. 查看错误日志: `pm2 logs cors-proxy-server --err`
3. 检查系统资源: `free -h && df -h`
4. 重启服务: `pm2 restart cors-proxy-server`

### 高错误率告警

**检查步骤**:
1. 查看错误日志: `pm2 logs cors-proxy-server --err --lines 100`
2. 测试B站API: `curl https://api.bilibili.com`
3. 检查网络连接: `ping api.bilibili.com`
4. 验证配置: `node -e "require('./config/index.js')"`

### 高内存使用告警

**检查步骤**:
1. 查看内存使用: `pm2 monit`
2. 检查内存泄漏: `pm2 logs cors-proxy-server | grep -i memory`
3. 重启服务: `pm2 restart cors-proxy-server`
4. 如持续发生，考虑增加服务器内存

### 高CPU使用告警

**检查步骤**:
1. 查看CPU使用: `htop`
2. 检查请求频率: `pm2 logs cors-proxy-server | grep -c "$(date '+%Y-%m-%d %H:%M')"`
3. 检查是否有异常请求: `pm2 logs cors-proxy-server | grep -i error`
4. 考虑调整频率限制配置

## 📋 定期维护清单

### 每日检查
- [ ] 服务状态正常
- [ ] 健康检查通过
- [ ] 错误日志无异常
- [ ] 系统资源使用正常

### 每周维护
- [ ] 清理旧日志文件
- [ ] 检查备份文件
- [ ] 更新系统包: `sudo apt update && sudo apt upgrade`
- [ ] 检查磁盘空间使用

### 每月维护
- [ ] 检查Node.js版本更新
- [ ] 检查依赖包安全更新: `npm audit`
- [ ] 清理旧备份文件
- [ ] 性能指标分析

## 🔐 安全检查

### 定期安全检查

```bash
# 检查开放端口
nmap localhost

# 检查防火墙状态
sudo ufw status

# 检查依赖包漏洞
npm audit

# 检查系统更新
sudo apt list --upgradable
```

### 安全配置验证

```bash
# 验证CORS配置
curl -X OPTIONS -H "Origin: http://malicious-site.com" http://localhost:3001/api/bilibili/search

# 验证频率限制
for i in {1..10}; do curl http://localhost:3001/health; done

# 验证请求大小限制
curl -X POST -H "Content-Type: application/json" -d '{"data":"'$(head -c 2M /dev/zero | tr '\0' 'a')'"}' http://localhost:3001/api/bilibili/search
```

## 📞 紧急联系

### 紧急恢复步骤

1. **服务完全不可用**:
   ```bash
   pm2 stop cors-proxy-server
   pm2 start ecosystem.config.js
   ```

2. **配置问题**:
   ```bash
   cp .env.example .env
   # 重新配置环境变量
   pm2 restart cors-proxy-server
   ```

3. **代码问题**:
   ```bash
   # 恢复最近备份
   tar -xzf ~/backups/cors-proxy-server_*.tar.gz
   pm2 restart cors-proxy-server
   ```

### 联系信息

- **技术负责人**: [联系方式]
- **运维团队**: [联系方式]
- **紧急热线**: [电话号码]

---

## 📚 相关命令速查

```bash
# PM2 常用命令
pm2 start ecosystem.config.js    # 启动应用
pm2 stop cors-proxy-server       # 停止应用
pm2 restart cors-proxy-server    # 重启应用
pm2 reload cors-proxy-server     # 零停机重启
pm2 delete cors-proxy-server     # 删除应用
pm2 logs cors-proxy-server       # 查看日志
pm2 monit                        # 监控面板
pm2 save                         # 保存配置
pm2 resurrect                    # 恢复保存的配置

# 系统监控命令
htop                             # 系统资源监控
free -h                          # 内存使用情况
df -h                            # 磁盘使用情况
netstat -tlnp                    # 网络连接状态
ps aux | grep node               # Node.js进程

# 日志相关命令
tail -f logs/combined.log        # 实时查看日志
grep -i error logs/combined.log  # 搜索错误日志
find logs/ -name "*.log" -mtime +7 -delete  # 清理旧日志
```