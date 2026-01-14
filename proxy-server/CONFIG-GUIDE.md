# 配置指南

本文档详细说明CORS代理服务器的配置选项和最佳实践。

## 📋 目录

- [环境配置](#环境配置)
- [配置文件](#配置文件)
- [配置选项详解](#配置选项详解)
- [环境特定配置](#环境特定配置)
- [安全配置](#安全配置)
- [性能调优](#性能调优)
- [配置验证](#配置验证)

## 🌍 环境配置

### 支持的环境

- **development**: 开发环境
- **staging**: 测试环境
- **production**: 生产环境

### 快速设置环境

```bash
# 使用脚本设置环境
npm run setup-env

# 或手动设置
cp .env.production .env  # 生产环境
cp .env.staging .env     # 测试环境
cp .env.example .env     # 开发环境
```

## 📄 配置文件

### 配置文件优先级

1. `.env` - 当前环境配置 (最高优先级)
2. `.env.production` - 生产环境模板
3. `.env.staging` - 测试环境模板
4. `.env.example` - 开发环境模板

### 配置文件结构

```bash
proxy-server/
├── .env                 # 当前环境配置
├── .env.example         # 开发环境模板
├── .env.staging         # 测试环境模板
├── .env.production      # 生产环境模板
└── config/
    └── index.js         # 配置加载器
```

## ⚙️ 配置选项详解

### 基础服务器配置

#### PORT
- **描述**: 服务器监听端口
- **类型**: 数字
- **默认值**: 3001
- **示例**: `PORT=3001`
- **注意**: 确保端口未被占用且防火墙已开放

#### NODE_ENV
- **描述**: 运行环境
- **类型**: 字符串
- **可选值**: `development`, `staging`, `production`
- **默认值**: `production`
- **示例**: `NODE_ENV=production`

### CORS配置

#### CORS_ORIGINS
- **描述**: 允许的跨域源域名列表
- **类型**: 逗号分隔的字符串
- **必需**: 是
- **示例**: `CORS_ORIGINS=http://localhost:5173,https://your-domain.com`
- **注意**: 
  - 不要使用通配符 `*`
  - 包含协议 (http/https)
  - 不要在末尾添加斜杠

### API配置

#### BILIBILI_API_BASE
- **描述**: B站API基础URL
- **类型**: URL字符串
- **默认值**: `https://api.bilibili.com`
- **示例**: `BILIBILI_API_BASE=https://api.bilibili.com`
- **注意**: 建议使用HTTPS

#### REQUEST_TIMEOUT
- **描述**: API请求超时时间 (毫秒)
- **类型**: 数字
- **默认值**: 10000 (10秒)
- **示例**: `REQUEST_TIMEOUT=15000`
- **建议**: 
  - 开发环境: 5000-10000ms
  - 生产环境: 10000-15000ms

### 安全配置

#### RATE_LIMIT_WINDOW_MS
- **描述**: 频率限制时间窗口 (毫秒)
- **类型**: 数字
- **默认值**: 900000 (15分钟)
- **示例**: `RATE_LIMIT_WINDOW_MS=900000`

#### RATE_LIMIT_MAX_REQUESTS
- **描述**: 时间窗口内最大请求数
- **类型**: 数字
- **默认值**: 100
- **示例**: `RATE_LIMIT_MAX_REQUESTS=200`

#### ALLOWED_DOMAINS (可选)
- **描述**: 允许访问的域名列表
- **类型**: 逗号分隔的字符串
- **示例**: `ALLOWED_DOMAINS=your-domain.com,www.your-domain.com`
- **注意**: 启用后只有指定域名可以访问

#### MAX_REQUEST_SIZE
- **描述**: 最大请求体大小
- **类型**: 字符串 (支持单位: b, kb, mb)
- **默认值**: `1mb`
- **示例**: `MAX_REQUEST_SIZE=512kb`

#### MAX_URL_LENGTH
- **描述**: 最大URL长度
- **类型**: 数字
- **默认值**: 2048
- **示例**: `MAX_URL_LENGTH=1024`

### 日志配置

#### LOG_LEVEL
- **描述**: 日志级别
- **类型**: 字符串
- **可选值**: `error`, `warn`, `info`, `debug`
- **默认值**: `info`
- **示例**: `LOG_LEVEL=warn`
- **建议**:
  - 开发环境: `debug`
  - 测试环境: `info`
  - 生产环境: `warn` 或 `error`

### 健康检查配置

#### HEALTH_CHECK_CACHE_MS
- **描述**: 健康检查结果缓存时间 (毫秒)
- **类型**: 数字
- **默认值**: 30000 (30秒)
- **示例**: `HEALTH_CHECK_CACHE_MS=60000`

#### HEALTH_CHECK_TIMEOUT
- **描述**: 健康检查超时时间 (毫秒)
- **类型**: 数字
- **默认值**: 5000 (5秒)
- **示例**: `HEALTH_CHECK_TIMEOUT=8000`

### 进程管理配置

#### GRACEFUL_SHUTDOWN_TIMEOUT
- **描述**: 优雅关闭超时时间 (毫秒)
- **类型**: 数字
- **默认值**: 10000 (10秒)
- **示例**: `GRACEFUL_SHUTDOWN_TIMEOUT=15000`

## 🌐 环境特定配置

### 开发环境 (.env.example)

```bash
# 开发环境配置特点
PORT=3001
NODE_ENV=development
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
LOG_LEVEL=debug
REQUEST_TIMEOUT=5000
RATE_LIMIT_MAX_REQUESTS=1000  # 更宽松的限制
```

**特点**:
- 详细的调试日志
- 宽松的频率限制
- 较短的超时时间
- 支持多个本地端口

### 测试环境 (.env.staging)

```bash
# 测试环境配置特点
PORT=3001
NODE_ENV=staging
CORS_ORIGINS=http://localhost:5173,http://test-domain.com
LOG_LEVEL=info
REQUEST_TIMEOUT=10000
RATE_LIMIT_MAX_REQUESTS=300
```

**特点**:
- 中等详细的日志
- 适中的频率限制
- 标准的超时时间
- 支持测试域名

### 生产环境 (.env.production)

```bash
# 生产环境配置特点
PORT=3001
NODE_ENV=production
CORS_ORIGINS=https://your-domain.com
LOG_LEVEL=warn
REQUEST_TIMEOUT=15000
RATE_LIMIT_MAX_REQUESTS=200
ALLOWED_DOMAINS=your-domain.com
```

**特点**:
- 最少的日志输出
- 严格的频率限制
- 较长的超时时间
- 启用域名访问控制
- 强制HTTPS

## 🔐 安全配置

### 基础安全配置

```bash
# 启用安全头
SECURITY_HEADERS=true
HSTS_MAX_AGE=31536000

# 域名访问控制
ALLOWED_DOMAINS=your-domain.com,www.your-domain.com

# 严格的CORS配置
CORS_ORIGINS=https://your-domain.com

# 请求大小限制
MAX_REQUEST_SIZE=512kb
MAX_URL_LENGTH=1024
```

### 高级安全配置

```bash
# 启用请求签名验证 (可选)
ENABLE_REQUEST_SIGNATURE=true
REQUEST_SIGNATURE_SECRET=your-secret-key

# IP白名单 (可选)
ALLOWED_IPS=127.0.0.1,::1,your-server-ip

# 禁用某些HTTP方法
DISABLED_METHODS=PUT,DELETE,PATCH
```

### 安全最佳实践

1. **永远不要使用通配符**: `CORS_ORIGINS=*` 是不安全的
2. **启用HTTPS**: 生产环境必须使用HTTPS
3. **设置合理的频率限制**: 防止滥用
4. **限制请求大小**: 防止DoS攻击
5. **启用域名访问控制**: 限制访问来源
6. **定期更新依赖**: 修复安全漏洞

## 🚀 性能调优

### 高并发配置

```bash
# 增加频率限制
RATE_LIMIT_MAX_REQUESTS=500
RATE_LIMIT_WINDOW_MS=600000  # 10分钟

# 优化超时设置
REQUEST_TIMEOUT=8000
HEALTH_CHECK_TIMEOUT=3000

# 启用压缩
ENABLE_COMPRESSION=true
COMPRESSION_LEVEL=6
```

### 缓存配置

```bash
# 启用响应缓存 (可选)
ENABLE_CACHE=true
CACHE_TTL=300  # 5分钟

# 健康检查缓存
HEALTH_CHECK_CACHE_MS=120000  # 2分钟
```

### PM2优化配置

在 `ecosystem.config.js` 中:

```javascript
module.exports = {
  apps: [{
    name: 'cors-proxy-server',
    script: 'server.js',
    instances: 'max',  // 使用所有CPU核心
    exec_mode: 'cluster',
    max_memory_restart: '500M',
    node_args: '--max-old-space-size=512'
  }]
};
```

## ✅ 配置验证

### 自动验证

```bash
# 验证当前配置
npm run validate-config

# 或直接运行
node scripts/validate-config.js
```

### 手动验证

```bash
# 检查配置语法
node -e "require('./config/index.js')"

# 测试服务启动
npm start

# 测试健康检查
curl http://localhost:3001/health
```

### 验证清单

- [ ] 所有必需配置项已设置
- [ ] 端口未被占用
- [ ] CORS源域名正确
- [ ] 频率限制合理
- [ ] 日志级别适当
- [ ] 安全配置启用
- [ ] 性能参数优化

## 🔧 配置工具

### 环境设置工具

```bash
# 交互式环境设置
npm run setup-env

# 直接设置生产环境
npm run setup-env production
```

### 配置验证工具

```bash
# 完整配置验证
npm run validate-config

# 快速语法检查
node -e "require('dotenv').config(); console.log('配置加载成功')"
```

### 配置比较工具

```bash
# 比较不同环境配置
diff .env.staging .env.production

# 查看当前配置
cat .env | grep -v '^#' | grep -v '^$'
```

## 🚨 常见配置错误

### 1. CORS配置错误

**错误**: `CORS_ORIGINS=*`
**正确**: `CORS_ORIGINS=https://your-domain.com`

### 2. 端口冲突

**错误**: 端口被其他服务占用
**解决**: 更改端口或停止冲突服务

### 3. 超时设置过小

**错误**: `REQUEST_TIMEOUT=1000`
**建议**: 至少5000ms

### 4. 日志级别不当

**错误**: 生产环境使用 `LOG_LEVEL=debug`
**建议**: 生产环境使用 `LOG_LEVEL=warn`

### 5. 频率限制过严

**错误**: `RATE_LIMIT_MAX_REQUESTS=10`
**建议**: 根据实际需求设置合理值

## 📞 配置支持

如果遇到配置问题:

1. 运行配置验证: `npm run validate-config`
2. 检查日志: `pm2 logs cors-proxy-server`
3. 验证网络连接: `curl https://api.bilibili.com`
4. 查看本文档的故障排除部分

---

## 📚 相关文档

- [部署指南](DEPLOYMENT.md)
- [运维指南](OPERATIONS.md)
- [API文档](README.md)