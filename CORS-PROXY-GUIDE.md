# CORS跨域问题与代理服务部署指南

## 问题背景

### 当前状态
应用目前使用Mock数据来避免CORS（跨域资源共享）问题。直接从浏览器前端调用B站API会被浏览器的同源策略阻止，导致所有API请求失败。

### 为什么需要代理服务
- **浏览器同源策略限制**：浏览器禁止前端JavaScript直接访问不同域名的API
- **B站API无CORS支持**：B站的API服务器没有设置允许跨域访问的响应头
- **生产环境需求**：生产环境需要实时的、真实的B站数据，而不是Mock数据

## 解决方案：部署CORS代理服务

### 方案概述
在服务器端部署一个代理服务，前端请求发送到代理服务器，代理服务器转发请求到B站API，然后将响应返回给前端。

```
前端应用 → 代理服务器 → B站API
         ← 代理服务器 ← B站API
```

### 方案选择

#### 方案1：使用Nginx反向代理（推荐）

**优点**：
- 性能高，稳定可靠
- 配置简单
- 与静态文件服务器集成
- 生产环境常用方案

**缺点**：
- 需要服务器管理权限
- 需要了解Nginx配置

#### 方案2：使用Node.js代理服务器

**优点**：
- 灵活，可以添加自定义逻辑
- 易于开发和调试
- 可以添加缓存、限流等功能

**缺点**：
- 需要额外的Node.js进程
- 性能略低于Nginx

---

## 方案1：Nginx反向代理配置

### 1. Nginx配置文件

创建或修改Nginx配置文件（通常在 `/etc/nginx/sites-available/` 或 `/etc/nginx/conf.d/`）：

```nginx
server {
    listen 80;
    server_name your-domain.com;  # 替换为你的域名

    # 前端静态文件
    location / {
        root /var/www/slay-the-spire-guide;  # 替换为你的前端构建目录
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # B站API代理 - 视频搜索
    location /api/bilibili/search {
        # 移除 /api/bilibili 前缀
        rewrite ^/api/bilibili/(.*)$ /$1 break;
        
        # 代理到B站API
        proxy_pass https://api.bilibili.com/x/web-interface/search/type;
        
        # 设置代理头
        proxy_set_header Host api.bilibili.com;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # 添加CORS头
        add_header Access-Control-Allow-Origin *;
        add_header Access-Control-Allow-Methods 'GET, POST, OPTIONS';
        add_header Access-Control-Allow-Headers 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range';
        
        # 处理OPTIONS预检请求
        if ($request_method = 'OPTIONS') {
            add_header Access-Control-Allow-Origin *;
            add_header Access-Control-Allow-Methods 'GET, POST, OPTIONS';
            add_header Access-Control-Allow-Headers 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range';
            add_header Access-Control-Max-Age 1728000;
            add_header Content-Type 'text/plain; charset=utf-8';
            add_header Content-Length 0;
            return 204;
        }
    }

    # B站API代理 - UP主信息
    location /api/bilibili/space {
        rewrite ^/api/bilibili/space/(.*)$ /x/space/acc/info break;
        
        proxy_pass https://api.bilibili.com;
        proxy_set_header Host api.bilibili.com;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        
        add_header Access-Control-Allow-Origin *;
        add_header Access-Control-Allow-Methods 'GET, POST, OPTIONS';
        add_header Access-Control-Allow-Headers 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range';
        
        if ($request_method = 'OPTIONS') {
            add_header Access-Control-Allow-Origin *;
            add_header Access-Control-Allow-Methods 'GET, POST, OPTIONS';
            add_header Access-Control-Allow-Headers 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range';
            add_header Access-Control-Max-Age 1728000;
            add_header Content-Type 'text/plain; charset=utf-8';
            add_header Content-Length 0;
            return 204;
        }
    }

    # B站API代理 - 视频详情
    location /api/bilibili/video {
        rewrite ^/api/bilibili/video/(.*)$ /x/web-interface/view break;
        
        proxy_pass https://api.bilibili.com;
        proxy_set_header Host api.bilibili.com;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        
        add_header Access-Control-Allow-Origin *;
        add_header Access-Control-Allow-Methods 'GET, POST, OPTIONS';
        add_header Access-Control-Allow-Headers 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range';
        
        if ($request_method = 'OPTIONS') {
            add_header Access-Control-Allow-Origin *;
            add_header Access-Control-Allow-Methods 'GET, POST, OPTIONS';
            add_header Access-Control-Allow-Headers 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range';
            add_header Access-Control-Max-Age 1728000;
            add_header Content-Type 'text/plain; charset=utf-8';
            add_header Content-Length 0;
            return 204;
        }
    }
}
```

### 2. 启用配置并重启Nginx

```bash
# 测试配置文件语法
sudo nginx -t

# 重启Nginx
sudo systemctl restart nginx

# 或者重新加载配置
sudo nginx -s reload
```

### 3. 修改前端代码

修改 `src/services/BilibiliAPI.ts`，将API请求指向代理服务器：

```typescript
// 在BilibiliAPI类的构造函数中
constructor() {
  // 生产环境使用代理，开发环境使用Mock
  const baseURL = import.meta.env.PROD 
    ? '/api/bilibili'  // 生产环境：使用Nginx代理
    : '';              // 开发环境：使用Mock数据
    
  this.axiosInstance = axios.create({
    baseURL,
    timeout: 10000,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

// 修改API端点
async searchVideos(
  keyword: string,
  page: number = 1,
  pageSize: number = 20
): Promise<VideoSearchResult> {
  const response = await this.axiosInstance.get('/search', {
    params: {
      keyword,
      search_type: 'video',
      page,
      page_size: pageSize,
    },
  });
  // ... 其余代码
}
```

---

## 方案2：Node.js代理服务器

### 1. 创建代理服务器

创建 `proxy-server/server.js`：

```javascript
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = 3001;

// 启用CORS
app.use(cors());
app.use(express.json());

// B站API基础URL
const BILIBILI_API_BASE = 'https://api.bilibili.com';

// 视频搜索代理
app.get('/api/bilibili/search', async (req, res) => {
  try {
    const response = await axios.get(`${BILIBILI_API_BASE}/x/web-interface/search/type`, {
      params: req.query,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    res.json(response.data);
  } catch (error) {
    console.error('代理请求失败:', error.message);
    res.status(500).json({ error: '代理请求失败' });
  }
});

// UP主信息代理
app.get('/api/bilibili/space', async (req, res) => {
  try {
    const response = await axios.get(`${BILIBILI_API_BASE}/x/space/acc/info`, {
      params: req.query,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    res.json(response.data);
  } catch (error) {
    console.error('代理请求失败:', error.message);
    res.status(500).json({ error: '代理请求失败' });
  }
});

// 视频详情代理
app.get('/api/bilibili/video', async (req, res) => {
  try {
    const response = await axios.get(`${BILIBILI_API_BASE}/x/web-interface/view`, {
      params: req.query,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    res.json(response.data);
  } catch (error) {
    console.error('代理请求失败:', error.message);
    res.status(500).json({ error: '代理请求失败' });
  }
});

app.listen(PORT, () => {
  console.log(`代理服务器运行在 http://localhost:${PORT}`);
});
```

### 2. 安装依赖

```bash
cd proxy-server
npm init -y
npm install express cors axios
```

### 3. 使用PM2部署（推荐）

```bash
# 安装PM2
npm install -g pm2

# 启动代理服务器
pm2 start server.js --name bilibili-proxy

# 设置开机自启
pm2 startup
pm2 save
```

### 4. 修改前端代码

```typescript
// 在.env.production中设置
VITE_API_PROXY_URL=http://your-server:3001
VITE_USE_MOCK_API=false

// 在BilibiliAPI.ts中
constructor() {
  const baseURL = import.meta.env.VITE_API_PROXY_URL || '';
  this.axiosInstance = axios.create({
    baseURL,
    timeout: 10000,
  });
}
```

---

## 部署步骤总结

### 开发环境（当前）
```bash
# 使用Mock数据
VITE_USE_MOCK_API=true
npm run dev
```

### 生产环境部署

#### 步骤1：构建前端
```bash
# 设置环境变量
echo "VITE_USE_MOCK_API=false" > .env.production

# 构建
npm run build

# 构建产物在 dist/ 目录
```

#### 步骤2：部署到服务器
```bash
# 上传dist目录到服务器
scp -r dist/* user@your-server:/var/www/slay-the-spire-guide/

# 或使用Git
git push origin main
# 在服务器上
cd /var/www/slay-the-spire-guide
git pull
npm run build
```

#### 步骤3：配置Nginx（选择方案1）
```bash
# 复制上面的Nginx配置
sudo nano /etc/nginx/sites-available/slay-the-spire-guide

# 创建软链接
sudo ln -s /etc/nginx/sites-available/slay-the-spire-guide /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重启Nginx
sudo systemctl restart nginx
```

#### 或步骤3：启动Node.js代理（选择方案2）
```bash
# 上传proxy-server目录
scp -r proxy-server user@your-server:/opt/

# 在服务器上
cd /opt/proxy-server
npm install
pm2 start server.js --name bilibili-proxy
pm2 save
```

---

## 环境变量配置

### .env（开发环境）
```bash
# 使用Mock数据
VITE_USE_MOCK_API=true
```

### .env.production（生产环境）
```bash
# 使用真实API（通过代理）
VITE_USE_MOCK_API=false

# 如果使用Node.js代理服务器
VITE_API_PROXY_URL=http://your-server:3001
```

---

## 测试验证

### 1. 测试代理服务器
```bash
# 测试视频搜索
curl "http://your-server/api/bilibili/search?keyword=杀戮尖塔&search_type=video&page=1&page_size=10"

# 测试UP主信息
curl "http://your-server/api/bilibili/space?mid=37663924"
```

### 2. 测试前端应用
1. 打开浏览器访问 `http://your-domain.com`
2. 打开浏览器开发者工具（F12）
3. 查看Network标签，确认API请求成功
4. 查看Console标签，应该看到 "🌐 使用真实API模式"

---

## 常见问题

### Q1: Nginx配置后仍然出现CORS错误
**A**: 检查以下几点：
- 确认Nginx配置中的 `add_header` 指令正确
- 确认OPTIONS预检请求被正确处理
- 检查Nginx错误日志：`sudo tail -f /var/log/nginx/error.log`

### Q2: 代理服务器返回403或其他错误
**A**: B站可能有反爬虫机制：
- 添加合适的User-Agent头
- 考虑添加请求限流
- 可能需要添加Cookie或其他认证信息

### Q3: 性能问题
**A**: 优化建议：
- 使用Nginx缓存：添加 `proxy_cache` 配置
- 使用CDN加速
- 在代理服务器添加Redis缓存

### Q4: 如何切换回Mock数据
**A**: 修改环境变量：
```bash
# 在.env.production中
VITE_USE_MOCK_API=true

# 重新构建
npm run build
```

---

## 安全建议

1. **限流保护**：添加请求频率限制，防止滥用
2. **日志记录**：记录所有代理请求，便于监控和调试
3. **HTTPS**：生产环境必须使用HTTPS
4. **防火墙**：限制代理服务器只能被前端应用访问
5. **监控告警**：设置API调用失败的告警机制

---

## 相关文件

- `src/services/BilibiliAPI.ts` - B站API封装
- `.env` - 开发环境配置
- `.env.production` - 生产环境配置
- `CORS-PROXY-GUIDE.md` - 本文档

---

## 更新日志

- 2024-01-13: 创建文档，记录CORS问题和解决方案
- 待更新: 实际部署后的配置和问题记录

---

## 联系方式

如有问题，请查看：
- [Nginx官方文档](https://nginx.org/en/docs/)
- [Express.js文档](https://expressjs.com/)
- [B站API文档](https://github.com/SocialSisterYi/bilibili-API-collect)
