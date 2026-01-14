# Design Document: CORS代理实施

## Overview

本设计文档描述了为杀戮尖塔指南应用实施CORS代理解决方案的技术架构和实现方案。通过在阿里云服务器上部署Node.js代理服务器，解决前端直接调用B站API时遇到的跨域问题，使应用能够从Mock数据模式切换到真实API模式。

### 核心目标
- 解决前端调用B站API的CORS跨域问题
- 保持开发环境的Mock数据模式不变
- 提供生产环境的真实API数据访问
- 确保系统的稳定性和可维护性

## Architecture

### 系统架构图

```mermaid
graph TB
    subgraph "用户浏览器"
        FE[前端应用<br/>React + TypeScript]
    end
    
    subgraph "阿里云服务器 (115.29.208.35)"
        PS[代理服务器<br/>Node.js + Express]
        PM[进程管理器<br/>PM2]
    end
    
    subgraph "B站服务器"
        API1[视频搜索API<br/>/x/web-interface/search/type]
        API2[UP主信息API<br/>/x/space/acc/info]
        API3[视频详情API<br/>/x/web-interface/view]
    end
    
    FE -->|HTTPS请求| PS
    PS -->|转发请求| API1
    PS -->|转发请求| API2
    PS -->|转发请求| API3
    PM -->|管理| PS
    
    style FE fill:#e1f5fe
    style PS fill:#f3e5f5
    style PM fill:#fff3e0
    style API1 fill:#e8f5e8
    style API2 fill:#e8f5e8
    style API3 fill:#e8f5e8
```

### 请求流程图

```mermaid
sequenceDiagram
    participant FE as 前端应用
    participant PS as 代理服务器
    participant BA as B站API
    
    FE->>PS: 1. 发送API请求<br/>/api/bilibili/search?keyword=杀戮尖塔
    PS->>PS: 2. 添加User-Agent等头信息
    PS->>BA: 3. 转发到B站API<br/>/x/web-interface/search/type
    BA->>PS: 4. 返回JSON响应
    PS->>PS: 5. 添加CORS头
    PS->>FE: 6. 返回带CORS头的响应
    
    Note over FE,BA: 支持OPTIONS预检请求
    FE->>PS: OPTIONS /api/bilibili/search
    PS->>FE: 200 OK + CORS头
```

## Components and Interfaces

### 1. 代理服务器 (Proxy Server)

**技术栈**: Node.js + Express.js + Axios

**核心职责**:
- 接收前端API请求
- 转发请求到B站API
- 添加CORS响应头
- 错误处理和日志记录

**接口定义**:
```typescript
interface ProxyServerConfig {
  port: number;
  corsOrigins: string[];
  bilibiliApiBase: string;
  requestTimeout: number;
  rateLimitWindow: number;
  rateLimitMax: number;
}

interface ProxyEndpoint {
  path: string;
  method: 'GET' | 'POST';
  targetUrl: string;
  transformRequest?: (req: Request) => any;
  transformResponse?: (data: any) => any;
}
```

### 2. API端点映射器 (API Endpoint Mapper)

**职责**: 定义前端请求路径到B站API的映射关系

**映射配置**:
```typescript
const API_MAPPINGS: ProxyEndpoint[] = [
  {
    path: '/api/bilibili/search',
    method: 'GET',
    targetUrl: 'https://api.bilibili.com/x/web-interface/search/type',
    transformRequest: (req) => ({
      ...req.query,
      search_type: 'video'
    })
  },
  {
    path: '/api/bilibili/space',
    method: 'GET', 
    targetUrl: 'https://api.bilibili.com/x/space/acc/info'
  },
  {
    path: '/api/bilibili/video',
    method: 'GET',
    targetUrl: 'https://api.bilibili.com/x/web-interface/view'
  }
];
```

### 3. CORS中间件 (CORS Middleware)

**职责**: 处理跨域请求和预检请求

**配置**:
```typescript
interface CORSConfig {
  origin: string | string[] | boolean;
  methods: string[];
  allowedHeaders: string[];
  credentials: boolean;
  maxAge: number;
}

const corsConfig: CORSConfig = {
  origin: ['http://localhost:5173', 'https://your-domain.com'],
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization', 
    'X-Requested-With',
    'User-Agent'
  ],
  credentials: false,
  maxAge: 86400 // 24小时
};
```

### 4. 前端API客户端适配器 (Frontend API Adapter)

**职责**: 根据环境变量选择使用Mock API或代理API

**接口定义**:
```typescript
interface APIClientConfig {
  useMockAPI: boolean;
  proxyBaseURL?: string;
  timeout: number;
  retryAttempts: number;
}

class APIClientFactory {
  static create(config: APIClientConfig): BilibiliAPI | MockBilibiliAPI;
}
```

### 5. 环境配置管理器 (Environment Config Manager)

**职责**: 管理不同环境下的配置

**配置结构**:
```typescript
interface EnvironmentConfig {
  // 开发环境
  development: {
    useMockAPI: true;
    apiTimeout: 5000;
  };
  
  // 生产环境
  production: {
    useMockAPI: false;
    proxyBaseURL: string;
    apiTimeout: 10000;
  };
}
```

## Data Models

### 1. 代理请求模型

```typescript
interface ProxyRequest {
  originalUrl: string;
  method: string;
  headers: Record<string, string>;
  query: Record<string, any>;
  body?: any;
  timestamp: Date;
  clientIP: string;
}
```

### 2. 代理响应模型

```typescript
interface ProxyResponse {
  statusCode: number;
  headers: Record<string, string>;
  data: any;
  processingTime: number;
  success: boolean;
  error?: string;
}
```

### 3. 日志记录模型

```typescript
interface RequestLog {
  id: string;
  timestamp: Date;
  method: string;
  path: string;
  clientIP: string;
  userAgent: string;
  statusCode: number;
  responseTime: number;
  error?: string;
}
```

### 4. 健康检查模型

```typescript
interface HealthCheckResult {
  status: 'healthy' | 'unhealthy';
  timestamp: Date;
  uptime: number;
  memoryUsage: {
    used: number;
    total: number;
  };
  bilibiliApiStatus: 'reachable' | 'unreachable';
  lastError?: string;
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, I identified several areas where properties can be consolidated:

- Properties 2.1 and 2.3 both test CORS headers in responses - these can be combined into one comprehensive CORS header property
- Properties 4.3 and 5.1 are identical (testing VITE_USE_MOCK_API=false) - consolidate into one property
- Properties 6.2 and 6.3 both test error handling - can be combined into a comprehensive error handling property
- Several properties test request forwarding behavior (1.2, 3.4, 3.5) - these can be combined into one comprehensive forwarding property

### Core Properties

**Property 1: Request forwarding preserves data integrity**
*For any* valid API request sent to the proxy server, the forwarded request to Bilibili API should preserve all original query parameters, request body, and include appropriate headers (including User-Agent)
**Validates: Requirements 1.2, 3.4, 3.5**

**Property 2: All responses include CORS headers**
*For any* response returned by the proxy server, it should include all necessary CORS headers (Access-Control-Allow-Origin, Access-Control-Allow-Methods, Access-Control-Allow-Headers)
**Validates: Requirements 2.1, 2.3**

**Property 3: OPTIONS requests return proper CORS preflight response**
*For any* OPTIONS request sent to any proxy endpoint, the server should return a 200 status with appropriate CORS preflight headers
**Validates: Requirements 2.2**

**Property 4: Error conditions return appropriate HTTP status codes**
*For any* error condition (network failure, invalid request, internal error), the proxy server should return the appropriate HTTP status code (400 for bad requests, 500 for internal errors, 502 for upstream failures)
**Validates: Requirements 1.4, 6.1, 6.2, 6.3**

**Property 5: All requests are logged with required information**
*For any* request processed by the proxy server, a log entry should be created containing timestamp, method, path, client IP, and response status code
**Validates: Requirements 6.4**

**Property 6: Environment configuration controls API mode**
*For any* environment configuration, when VITE_USE_MOCK_API is false, the frontend application should use the real API mode instead of mock mode
**Validates: Requirements 4.3, 5.1**

**Property 7: Configuration precedence is respected**
*For any* configuration setting, environment variables should override default values, and explicit proxy URL settings should be used when provided
**Validates: Requirements 5.5**

**Property 8: Request timeouts are enforced**
*For any* request processed by the proxy server, if the upstream request exceeds the configured timeout, the proxy should return a timeout error
**Validates: Requirements 7.1**

**Property 9: Request size limits are enforced**
*For any* request with a body larger than the configured limit, the proxy server should reject the request with a 413 status code
**Validates: Requirements 7.2**

**Property 10: Rate limiting prevents abuse**
*For any* client making requests faster than the configured rate limit, subsequent requests should be rejected with a 429 status code
**Validates: Requirements 7.4**

**Property 11: Origin-based access control works when enabled**
*For any* request from a non-allowed origin (when origin filtering is enabled), the proxy server should reject the request
**Validates: Requirements 7.5**

**Property 12: Process manager handles failures gracefully**
*For any* proxy server process that exits unexpectedly, the process manager should automatically restart the service
**Validates: Requirements 8.2**

**Property 13: Graceful shutdown preserves ongoing requests**
*For any* ongoing requests when a shutdown signal is received, the proxy server should complete those requests before terminating
**Validates: Requirements 8.3**

**Property 14: Configuration changes are applied correctly**
*For any* configuration parameter (environment variable or config file), changes should be reflected in the proxy server behavior
**Validates: Requirements 8.5**

**Property 15: Frontend error handling consistency**
*For any* API error response, the frontend application should handle it using the same error handling and retry logic regardless of whether it comes from mock or real API
**Validates: Requirements 4.5**

<function_calls>
<invoke name="prework">
<parameter name="featureName">cors-proxy-implementation

## Error Handling

### 错误分类和处理策略

#### 1. 网络错误 (Network Errors)
- **连接超时**: 返回504 Gateway Timeout
- **DNS解析失败**: 返回502 Bad Gateway  
- **连接被拒绝**: 返回502 Bad Gateway
- **SSL证书错误**: 返回502 Bad Gateway

#### 2. 客户端错误 (Client Errors)
- **无效请求路径**: 返回404 Not Found
- **请求体过大**: 返回413 Payload Too Large
- **请求频率过高**: 返回429 Too Many Requests
- **不支持的HTTP方法**: 返回405 Method Not Allowed

#### 3. 服务器错误 (Server Errors)
- **内部处理异常**: 返回500 Internal Server Error
- **配置错误**: 返回500 Internal Server Error
- **内存不足**: 返回503 Service Unavailable

#### 4. 上游API错误 (Upstream API Errors)
- **B站API返回错误**: 透传原始状态码和错误信息
- **B站API限流**: 返回429 Too Many Requests
- **B站API维护**: 返回503 Service Unavailable

### 错误响应格式

```typescript
interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
    requestId: string;
  };
}
```

### 错误恢复机制

1. **自动重试**: 对于临时性网络错误，实施指数退避重试
2. **熔断器**: 当上游API持续失败时，暂时停止转发请求
3. **降级处理**: 在代理服务不可用时，前端自动切换回Mock模式
4. **健康检查**: 定期检查代理服务器和上游API的可用性

## Testing Strategy

### 测试方法论

本项目采用双重测试策略，结合单元测试和属性测试来确保系统的正确性和可靠性：

- **单元测试**: 验证特定示例、边界情况和错误条件
- **属性测试**: 验证通用属性在所有输入下都成立
- 两种测试方法互补，提供全面的测试覆盖

### 测试框架选择

- **Node.js代理服务器**: Jest + Supertest
- **前端应用**: Vitest + React Testing Library
- **属性测试**: fast-check (JavaScript/TypeScript)
- **集成测试**: Docker Compose + Newman (Postman)

### 单元测试策略

#### 代理服务器测试
- API端点路由测试
- CORS头设置测试
- 错误处理测试
- 请求转发测试
- 配置加载测试

#### 前端适配器测试
- 环境变量读取测试
- API客户端工厂测试
- 错误处理一致性测试
- Mock/Real API切换测试

### 属性测试配置

每个属性测试必须：
- 运行最少100次迭代（由于随机化）
- 引用其设计文档属性
- 使用标签格式：**Feature: cors-proxy-implementation, Property {number}: {property_text}**

#### 属性测试示例

```typescript
// Property 1: Request forwarding preserves data integrity
describe('Property 1: Request forwarding preserves data integrity', () => {
  it('should preserve query parameters and add User-Agent header', 
    async () => {
      await fc.assert(fc.asyncProperty(
        fc.record({
          keyword: fc.string(),
          page: fc.integer(1, 100),
          pageSize: fc.integer(1, 50)
        }),
        async (params) => {
          const response = await request(app)
            .get('/api/bilibili/search')
            .query(params);
          
          // Verify request was forwarded with all parameters
          expect(mockAxios.get).toHaveBeenCalledWith(
            expect.stringContaining('/x/web-interface/search/type'),
            expect.objectContaining({
              params: expect.objectContaining(params),
              headers: expect.objectContaining({
                'User-Agent': expect.any(String)
              })
            })
          );
        }
      ), { numRuns: 100 });
    }
  );
});
```

### 集成测试策略

#### 端到端测试场景
1. **完整请求流程**: 前端 → 代理 → B站API → 响应
2. **CORS预检请求**: OPTIONS请求处理
3. **错误传播**: 上游错误正确传递到前端
4. **环境切换**: Mock/Real API模式切换

#### 性能测试
- 并发请求处理能力
- 内存使用监控
- 响应时间测量
- 错误率统计

### 测试环境配置

#### 开发环境
```bash
# 使用Mock B站API进行测试
VITE_USE_MOCK_API=true
NODE_ENV=test
```

#### 集成测试环境
```bash
# 使用真实代理服务器
VITE_USE_MOCK_API=false
VITE_API_PROXY_URL=http://localhost:3001
PROXY_PORT=3001
CORS_ORIGINS=http://localhost:5173
```

### 测试数据管理

#### Mock数据策略
- 使用现有的MockBilibiliAPI作为测试基准
- 创建测试专用的Mock响应数据
- 模拟各种错误场景和边界情况

#### 测试隔离
- 每个测试使用独立的服务器实例
- 清理测试数据和状态
- 避免测试间的相互影响

---

## 部署架构

### 服务器环境要求

**阿里云服务器配置**:
- **操作系统**: Ubuntu 20.04 LTS 或 CentOS 8
- **CPU**: 最少1核，推荐2核
- **内存**: 最少1GB，推荐2GB
- **存储**: 最少20GB SSD
- **网络**: 公网IP (115.29.208.35)

### 部署组件

#### 1. Node.js运行环境
```bash
# 安装Node.js 18.x LTS
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 验证安装
node --version  # v18.x.x
npm --version   # 9.x.x
```

#### 2. PM2进程管理器
```bash
# 全局安装PM2
sudo npm install -g pm2

# 配置PM2开机自启
pm2 startup
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u $USER --hp $HOME
```

#### 3. Nginx反向代理 (可选)
```bash
# 安装Nginx
sudo apt update
sudo apt install nginx

# 启用并启动Nginx
sudo systemctl enable nginx
sudo systemctl start nginx
```

### 部署流程

#### 阶段1: 服务器准备
1. 连接到阿里云服务器
2. 更新系统包
3. 安装Node.js和PM2
4. 配置防火墙规则

#### 阶段2: 代码部署
1. 克隆或上传代码到服务器
2. 安装依赖包
3. 配置环境变量
4. 运行测试验证

#### 阶段3: 服务启动
1. 使用PM2启动代理服务器
2. 配置Nginx (如果使用)
3. 验证服务可访问性
4. 配置监控和日志

#### 阶段4: 前端部署
1. 构建生产版本前端应用
2. 上传到服务器或CDN
3. 配置环境变量
4. 验证端到端功能

### 监控和维护

#### 日志管理
- PM2自动日志轮转
- 错误日志告警
- 访问日志分析

#### 性能监控
- CPU和内存使用率
- 请求响应时间
- 错误率统计
- API调用频率

#### 安全措施
- 防火墙配置
- 请求频率限制
- HTTPS证书配置
- 定期安全更新

---

## 相关文件

- `proxy-server/server.js` - 代理服务器主文件
- `proxy-server/config.js` - 配置管理
- `proxy-server/middleware/cors.js` - CORS中间件
- `proxy-server/routes/bilibili.js` - B站API路由
- `src/services/BilibiliAPI.ts` - 前端API客户端
- `.env.production` - 生产环境配置
- `ecosystem.config.js` - PM2配置文件
- `nginx.conf` - Nginx配置文件

---

## 技术决策记录

### 1. 选择Node.js而非Nginx作为代理
**决策**: 使用Node.js + Express作为代理服务器
**原因**: 
- 更灵活的请求/响应处理
- 易于添加自定义逻辑（日志、监控、缓存）
- 与前端技术栈一致
- 更好的错误处理和调试能力

### 2. 使用PM2进行进程管理
**决策**: 使用PM2而非systemd直接管理
**原因**:
- 自动重启和负载均衡
- 内置日志管理
- 简单的部署和监控
- 零停机重启支持

### 3. 保持Mock API作为后备方案
**决策**: 保留Mock API而非完全移除
**原因**:
- 开发环境的稳定性
- 测试环境的可控性
- 生产环境的降级能力
- 减少对外部API的依赖

### 4. 使用环境变量控制API模式
**决策**: 通过VITE_USE_MOCK_API控制API模式
**原因**:
- 构建时决定API模式
- 避免运行时开销
- 清晰的环境区分
- 便于CI/CD集成