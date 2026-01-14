const config = require('../config');

/**
 * 日志级别枚举
 */
const LogLevels = {
  ERROR: 'error',
  WARN: 'warn', 
  INFO: 'info',
  DEBUG: 'debug'
};

/**
 * 获取客户端IP地址
 */
function getClientIP(req) {
  return req.headers['x-forwarded-for'] ||
         req.headers['x-real-ip'] ||
         req.connection.remoteAddress ||
         req.socket.remoteAddress ||
         (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
         req.ip ||
         'unknown';
}

/**
 * 生成请求ID
 */
function generateRequestId() {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 格式化日志消息
 */
function formatLogMessage(level, message, data = null) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    level: level.toUpperCase(),
    message: message
  };

  if (data) {
    logEntry.data = data;
  }

  return JSON.stringify(logEntry);
}

/**
 * 请求日志记录中间件
 */
function requestLogger(req, res, next) {
  // 记录请求开始时间
  const startTime = Date.now();
  
  // 生成请求ID（如果没有的话）
  const requestId = req.headers['x-request-id'] || 
                   req.headers['x-correlation-id'] || 
                   generateRequestId();
  
  // 将请求ID添加到请求对象中，供后续中间件使用
  req.requestId = requestId;
  
  // 获取客户端信息
  const clientIP = getClientIP(req);
  const userAgent = req.headers['user-agent'] || 'unknown';
  
  // 记录请求开始日志
  const requestStartData = {
    requestId: requestId,
    method: req.method,
    url: req.originalUrl,
    path: req.path,
    query: req.query,
    clientIP: clientIP,
    userAgent: userAgent,
    contentType: req.headers['content-type'],
    contentLength: req.headers['content-length'],
    referer: req.headers['referer'],
    origin: req.headers['origin']
  };

  // 只在非生产环境记录详细的请求开始日志
  if (config.nodeEnv !== 'production' && config.logLevel === 'debug') {
    console.log(formatLogMessage(LogLevels.DEBUG, 'Request started', requestStartData));
  }

  // 监听响应结束事件
  res.on('finish', () => {
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    // 构建响应日志数据
    const responseLogData = {
      requestId: requestId,
      method: req.method,
      url: req.originalUrl,
      path: req.path,
      clientIP: clientIP,
      userAgent: userAgent,
      statusCode: res.statusCode,
      responseTime: responseTime,
      contentLength: res.get('content-length'),
      timestamp: new Date().toISOString()
    };

    // 根据状态码选择日志级别
    let logLevel = LogLevels.INFO;
    let logMessage = 'Request completed';

    if (res.statusCode >= 500) {
      logLevel = LogLevels.ERROR;
      logMessage = 'Request completed with server error';
    } else if (res.statusCode >= 400) {
      logLevel = LogLevels.WARN;
      logMessage = 'Request completed with client error';
    }

    // 记录响应日志
    console.log(formatLogMessage(logLevel, logMessage, responseLogData));

    // 如果响应时间过长，记录警告
    if (responseTime > 5000) {
      console.warn(formatLogMessage(LogLevels.WARN, 'Slow request detected', {
        requestId: requestId,
        url: req.originalUrl,
        responseTime: responseTime
      }));
    }
  });

  // 监听响应错误事件
  res.on('error', (error) => {
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    const errorLogData = {
      requestId: requestId,
      method: req.method,
      url: req.originalUrl,
      clientIP: clientIP,
      userAgent: userAgent,
      responseTime: responseTime,
      error: error.message,
      timestamp: new Date().toISOString()
    };

    console.error(formatLogMessage(LogLevels.ERROR, 'Response error', errorLogData));
  });

  next();
}

/**
 * 代理请求日志记录器
 */
function logProxyRequest(req, targetUrl, params = null) {
  const logData = {
    requestId: req.requestId,
    method: req.method,
    originalUrl: req.originalUrl,
    targetUrl: targetUrl,
    params: params,
    clientIP: getClientIP(req),
    timestamp: new Date().toISOString()
  };

  console.log(formatLogMessage(LogLevels.INFO, 'Proxying request', logData));
}

/**
 * 代理响应日志记录器
 */
function logProxyResponse(req, targetUrl, statusCode, responseTime, error = null) {
  const logData = {
    requestId: req.requestId,
    method: req.method,
    originalUrl: req.originalUrl,
    targetUrl: targetUrl,
    statusCode: statusCode,
    responseTime: responseTime,
    clientIP: getClientIP(req),
    timestamp: new Date().toISOString()
  };

  if (error) {
    logData.error = error.message;
    console.error(formatLogMessage(LogLevels.ERROR, 'Proxy request failed', logData));
  } else {
    console.log(formatLogMessage(LogLevels.INFO, 'Proxy request completed', logData));
  }
}

/**
 * 系统日志记录器
 */
function logSystemEvent(level, message, data = null) {
  console.log(formatLogMessage(level, message, data));
}

/**
 * 健康检查日志过滤器
 */
function skipHealthCheckLogs(req, res) {
  // 跳过健康检查端点的日志
  return req.url === '/health' || req.url === '/health/';
}

/**
 * Morgan日志格式配置
 */
function createMorganFormat() {
  // 自定义Morgan格式，包含请求ID
  return (tokens, req, res) => {
    const logData = {
      requestId: req.requestId || 'unknown',
      method: tokens.method(req, res),
      url: tokens.url(req, res),
      status: tokens.status(req, res),
      responseTime: tokens['response-time'](req, res),
      contentLength: tokens.res(req, res, 'content-length'),
      userAgent: tokens['user-agent'](req, res),
      clientIP: getClientIP(req),
      timestamp: new Date().toISOString()
    };

    return JSON.stringify(logData);
  };
}

module.exports = {
  LogLevels,
  requestLogger,
  logProxyRequest,
  logProxyResponse,
  logSystemEvent,
  skipHealthCheckLogs,
  createMorganFormat,
  getClientIP,
  generateRequestId,
  formatLogMessage
};