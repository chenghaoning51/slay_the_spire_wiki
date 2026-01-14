const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const config = require('./config');
const { corsMiddleware, corsErrorHandler, handlePreflight } = require('./middleware/cors');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { requestLogger, skipHealthCheckLogs, createMorganFormat, logSystemEvent, LogLevels } = require('./middleware/logger');
const { securityMiddleware } = require('./middleware/security');
const { basicRateLimiter, apiRateLimiter, domainAccessControl, healthCheckRateLimiter } = require('./middleware/rateLimiter');

const app = express();

// 基础安全中间件
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// 基础频率限制中间件
app.use(basicRateLimiter);

// 域名访问控制中间件（可选）
app.use(domainAccessControl);

// CORS中间件 - 处理跨域请求
app.use(corsMiddleware);
app.use(corsErrorHandler);

// 手动处理OPTIONS预检请求（备用方案）
app.use(handlePreflight);

// 请求日志中间件
if (config.nodeEnv !== 'test') {
  // 使用自定义请求日志记录器
  app.use(requestLogger);
  
  // 使用Morgan作为备用日志记录器（可选）
  if (config.logLevel === 'debug') {
    app.use(morgan(createMorganFormat(), {
      skip: skipHealthCheckLogs
    }));
  }
}

// 请求解析中间件 - 使用配置的大小限制
app.use(express.json({ limit: config.maxRequestSize })); // JSON请求体解析，限制大小
app.use(express.urlencoded({ extended: true, limit: config.maxRequestSize })); // URL编码请求体解析

// 安全中间件 - 请求超时和大小限制
app.use(securityMiddleware);

// B站API路由 - 应用API特定的频率限制
const bilibiliRoutes = require('./routes/bilibili');
app.use('/api/bilibili', apiRateLimiter, bilibiliRoutes);

// 健康检查路由 - 应用健康检查特定的频率限制
const healthRoutes = require('./routes/health');
app.use('/health', healthCheckRateLimiter, healthRoutes);

// 404处理中间件
app.use(notFoundHandler);

// 统一错误处理中间件
app.use(errorHandler);

// 启动服务器 (仅在非测试环境下)
let server;
if (process.env.NODE_ENV !== 'test') {
  server = app.listen(config.port, () => {
    logSystemEvent(LogLevels.INFO, 'CORS代理服务器启动成功', {
      port: config.port,
      environment: config.nodeEnv,
      corsOrigins: config.corsOrigins,
      startTime: new Date().toISOString(),
      nodeVersion: process.version,
      pid: process.pid
    });
  });

  // 优雅关闭处理
  process.on('SIGTERM', () => {
    logSystemEvent(LogLevels.INFO, '收到SIGTERM信号，开始优雅关闭...');
    
    const shutdownTimer = setTimeout(() => {
      logSystemEvent(LogLevels.WARN, '优雅关闭超时，强制退出');
      process.exit(1);
    }, config.gracefulShutdownTimeout);
    
    server.close(() => {
      clearTimeout(shutdownTimer);
      logSystemEvent(LogLevels.INFO, '服务器已关闭');
      process.exit(0);
    });
  });

  process.on('SIGINT', () => {
    logSystemEvent(LogLevels.INFO, '收到SIGINT信号，开始优雅关闭...');
    
    const shutdownTimer = setTimeout(() => {
      logSystemEvent(LogLevels.WARN, '优雅关闭超时，强制退出');
      process.exit(1);
    }, config.gracefulShutdownTimeout);
    
    server.close(() => {
      clearTimeout(shutdownTimer);
      logSystemEvent(LogLevels.INFO, '服务器已关闭');
      process.exit(0);
    });
  });
}

module.exports = app;