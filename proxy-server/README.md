# CORS代理服务器

为杀戮尖塔指南应用提供CORS代理服务，解决前端直接调用B站API时的跨域问题。

## 项目结构

```
proxy-server/
├── config/           # 配置文件
│   └── index.js     # 主配置文件
├── middleware/       # Express中间件
├── routes/          # API路由
├── utils/           # 工具函数
├── tests/           # 测试文件
├── logs/            # 日志文件
├── server.js        # 服务器入口文件
├── package.json     # 项目依赖
├── ecosystem.config.js  # PM2配置
└── README.md        # 项目说明
```

## 安装依赖

```bash
cd proxy-server
npm install
```

## 环境配置

复制 `.env.example` 到 `.env` 并根据需要修改配置：

```bash
cp .env.example .env
```

## 运行服务器

### 开发模式
```bash
npm run dev
```

### 生产模式
```bash
npm start
```

### 使用PM2运行
```bash
pm2 start ecosystem.config.js
```

## 测试

```bash
# 运行所有测试
npm test

# 监听模式运行测试
npm run test:watch
```

## API端点

- `GET /api/bilibili/search` - B站视频搜索
- `GET /api/bilibili/space` - UP主信息
- `GET /api/bilibili/video` - 视频详情
- `GET /health` - 健康检查

## 部署

详细部署说明请参考项目根目录的部署文档。