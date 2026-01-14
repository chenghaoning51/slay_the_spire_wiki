# Requirements Document

## Introduction

为杀戮尖塔指南应用解决CORS跨域问题，通过在阿里云服务器上部署代理服务，使前端能够正常调用B站API获取真实数据，替代当前的Mock数据方案。

## Glossary

- **CORS**: Cross-Origin Resource Sharing，跨域资源共享
- **Proxy_Server**: 代理服务器，转发前端请求到B站API
- **Frontend_App**: 前端应用，React + TypeScript构建的杀戮尖塔指南应用
- **Bilibili_API**: B站官方API接口
- **Aliyun_Server**: 阿里云服务器，公网IP为115.29.208.35
- **Mock_API**: 当前使用的模拟数据API
- **Real_API**: 通过代理服务器调用的真实B站API

## Requirements

### Requirement 1: 代理服务器部署

**User Story:** 作为开发者，我需要在阿里云服务器上部署一个代理服务器，以便前端应用能够通过代理访问B站API。

#### Acceptance Criteria

1. WHEN 代理服务器启动时，THE Proxy_Server SHALL 监听指定端口并准备接收请求
2. WHEN 前端发送API请求到代理服务器时，THE Proxy_Server SHALL 转发请求到对应的B站API端点
3. WHEN B站API返回响应时，THE Proxy_Server SHALL 添加CORS头并返回给前端
4. WHEN 代理服务器遇到错误时，THE Proxy_Server SHALL 返回适当的错误响应和状态码
5. THE Proxy_Server SHALL 支持视频搜索、UP主信息和视频详情三个主要API端点

### Requirement 2: CORS头配置

**User Story:** 作为前端开发者，我需要代理服务器正确设置CORS头，以便浏览器允许跨域请求。

#### Acceptance Criteria

1. WHEN 代理服务器返回响应时，THE Proxy_Server SHALL 包含Access-Control-Allow-Origin头
2. WHEN 浏览器发送OPTIONS预检请求时，THE Proxy_Server SHALL 正确处理并返回允许的方法和头信息
3. WHEN 前端发送实际请求时，THE Proxy_Server SHALL 包含所有必要的CORS响应头
4. THE Proxy_Server SHALL 支持GET和POST方法的跨域请求
5. THE Proxy_Server SHALL 允许常用的请求头如Content-Type、User-Agent等

### Requirement 3: API端点映射

**User Story:** 作为前端开发者，我需要代理服务器提供清晰的API端点映射，以便前端代码能够正确调用各种B站API功能。

#### Acceptance Criteria

1. WHEN 前端请求/api/bilibili/search时，THE Proxy_Server SHALL 转发到B站视频搜索API
2. WHEN 前端请求/api/bilibili/space时，THE Proxy_Server SHALL 转发到B站UP主信息API  
3. WHEN 前端请求/api/bilibili/video时，THE Proxy_Server SHALL 转发到B站视频详情API
4. WHEN 转发请求时，THE Proxy_Server SHALL 保持原始查询参数和请求体
5. WHEN 转发请求时，THE Proxy_Server SHALL 添加适当的User-Agent头以避免反爬虫限制

### Requirement 4: 前端代码适配

**User Story:** 作为前端开发者，我需要修改前端代码以支持在生产环境使用代理服务器，在开发环境继续使用Mock数据。

#### Acceptance Criteria

1. WHEN 应用在生产环境运行时，THE Frontend_App SHALL 使用代理服务器API
2. WHEN 应用在开发环境运行时，THE Frontend_App SHALL 继续使用Mock_API
3. WHEN 环境变量VITE_USE_MOCK_API为false时，THE Frontend_App SHALL 切换到Real_API模式
4. WHEN API模式切换时，THE Frontend_App SHALL 在控制台显示当前使用的API模式
5. THE Frontend_App SHALL 保持现有的错误处理和重试逻辑

### Requirement 5: 环境配置管理

**User Story:** 作为部署人员，我需要通过环境变量来控制API模式和代理服务器地址，以便在不同环境中灵活配置。

#### Acceptance Criteria

1. WHEN 设置VITE_USE_MOCK_API=false时，THE Frontend_App SHALL 使用真实API模式
2. WHEN 设置VITE_API_PROXY_URL时，THE Frontend_App SHALL 使用指定的代理服务器地址
3. WHEN 未设置代理服务器地址时，THE Frontend_App SHALL 使用默认的相对路径
4. THE Frontend_App SHALL 在构建时读取.env.production文件中的配置
5. THE Frontend_App SHALL 支持通过环境变量覆盖默认配置

### Requirement 6: 错误处理和监控

**User Story:** 作为系统管理员，我需要代理服务器具备完善的错误处理和日志记录功能，以便监控系统运行状态和排查问题。

#### Acceptance Criteria

1. WHEN 代理服务器无法连接到B站API时，THE Proxy_Server SHALL 返回适当的错误信息
2. WHEN 代理服务器接收到无效请求时，THE Proxy_Server SHALL 返回400错误状态码
3. WHEN 代理服务器发生内部错误时，THE Proxy_Server SHALL 记录错误日志并返回500状态码
4. THE Proxy_Server SHALL 记录所有请求的基本信息（时间、路径、状态码）
5. THE Proxy_Server SHALL 在启动时显示服务器状态和监听端口信息

### Requirement 7: 性能和安全

**User Story:** 作为系统管理员，我需要代理服务器具备基本的性能优化和安全防护措施，以确保服务稳定运行。

#### Acceptance Criteria

1. WHEN 代理服务器处理请求时，THE Proxy_Server SHALL 设置合理的超时时间
2. WHEN 代理服务器转发请求时，THE Proxy_Server SHALL 限制请求体大小以防止滥用
3. THE Proxy_Server SHALL 使用连接池来优化HTTP请求性能
4. THE Proxy_Server SHALL 添加基本的请求频率限制以防止滥用
5. THE Proxy_Server SHALL 只允许来自指定域名的请求（可选配置）

### Requirement 8: 部署和运维

**User Story:** 作为运维人员，我需要简单可靠的部署方案和进程管理，以确保代理服务器能够稳定运行并自动重启。

#### Acceptance Criteria

1. THE Proxy_Server SHALL 支持使用PM2进行进程管理
2. WHEN 代理服务器异常退出时，THE Process_Manager SHALL 自动重启服务
3. THE Proxy_Server SHALL 支持优雅关闭，正确处理正在进行的请求
4. THE Proxy_Server SHALL 提供健康检查端点用于监控
5. THE Proxy_Server SHALL 支持通过配置文件或环境变量进行配置