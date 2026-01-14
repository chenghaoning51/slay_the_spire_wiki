const config = require('../config');

/**
 * 错误类型枚举
 */
const ErrorTypes = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  CLIENT_ERROR: 'CLIENT_ERROR', 
  SERVER_ERROR: 'SERVER_ERROR',
  UPSTREAM_ERROR: 'UPSTREAM_ERROR',
  TIMEOUT: 'TIMEOUT',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  RATE_LIMIT_ERROR: 'RATE_LIMIT_ERROR'
};

/**
 * 自定义错误类
 */
class ProxyError extends Error {
  constructor(message, type, statusCode, details = null) {
    super(message);
    this.name = 'ProxyError';
    this.type = type;
    this.statusCode = statusCode;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

/**
 * 错误分类器 - 根据错误类型返回适当的HTTP状态码和错误信息
 */
function classifyError(error) {
  // 如果是自定义ProxyError，直接返回
  if (error instanceof ProxyError) {
    return {
      statusCode: error.statusCode,
      type: error.type,
      message: error.message,
      details: error.details
    };
  }

  // Axios错误处理
  if (error.isAxiosError) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return {
        statusCode: 504,
        type: ErrorTypes.TIMEOUT_ERROR,
        message: 'Request to upstream API timed out',
        details: { timeout: config.requestTimeout }
      };
    }

    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND' || error.code === 'ECONNRESET') {
      return {
        statusCode: 502,
        type: ErrorTypes.NETWORK_ERROR,
        message: 'Unable to connect to upstream API',
        details: { code: error.code }
      };
    }

    if (error.response) {
      // 上游API返回的错误
      const status = error.response.status;
      if (status >= 400 && status < 500) {
        return {
          statusCode: status,
          type: ErrorTypes.UPSTREAM_ERROR,
          message: error.response.data?.message || 'Upstream API client error',
          details: error.response.data
        };
      } else if (status >= 500) {
        return {
          statusCode: 502,
          type: ErrorTypes.UPSTREAM_ERROR,
          message: 'Upstream API server error',
          details: { upstreamStatus: status }
        };
      }
    }

    if (error.request) {
      return {
        statusCode: 502,
        type: ErrorTypes.NETWORK_ERROR,
        message: 'Network error when connecting to upstream API',
        details: null
      };
    }
  }

  // Express内置错误
  if (error.status) {
    if (error.status === 404) {
      return {
        statusCode: 404,
        type: ErrorTypes.CLIENT_ERROR,
        message: `Not Found - ${error.message}`,
        details: null
      };
    }

    if (error.status === 413) {
      return {
        statusCode: 413,
        type: ErrorTypes.CLIENT_ERROR,
        message: 'Request entity too large',
        details: { limit: config.maxRequestSize }
      };
    }

    if (error.status === 408) {
      return {
        statusCode: 408,
        type: ErrorTypes.TIMEOUT_ERROR,
        message: 'Request timeout',
        details: { timeout: config.requestTimeout }
      };
    }

    if (error.status >= 400 && error.status < 500) {
      return {
        statusCode: error.status,
        type: ErrorTypes.CLIENT_ERROR,
        message: error.message,
        details: null
      };
    }
  }

  // 验证错误
  if (error.name === 'ValidationError') {
    return {
      statusCode: 400,
      type: ErrorTypes.VALIDATION_ERROR,
      message: 'Request validation failed',
      details: error.details || null
    };
  }

  // 限流错误
  if (error.name === 'TooManyRequestsError') {
    return {
      statusCode: 429,
      type: ErrorTypes.RATE_LIMIT_ERROR,
      message: 'Too many requests',
      details: { retryAfter: error.retryAfter || 60 }
    };
  }

  // 默认服务器错误
  return {
    statusCode: 500,
    type: ErrorTypes.SERVER_ERROR,
    message: 'Internal server error',
    details: config.nodeEnv === 'development' ? { stack: error.stack } : null
  };
}

/**
 * 统一错误处理中间件
 */
function errorHandler(error, req, res, next) {
  // 如果响应已经发送，交给Express默认错误处理器
  if (res.headersSent) {
    return next(error);
  }

  // 分类错误
  const errorInfo = classifyError(error);
  
  // 生成请求ID（如果没有的话）
  const requestId = req.headers['x-request-id'] || 
                   req.headers['x-correlation-id'] || 
                   `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // 构建错误响应
  const errorResponse = {
    error: {
      code: errorInfo.type,
      message: errorInfo.message,
      timestamp: new Date().toISOString(),
      requestId: requestId,
      path: req.originalUrl,
      method: req.method
    }
  };

  // 在开发环境或特定错误类型下添加详细信息
  if (errorInfo.details && (config.nodeEnv === 'development' || errorInfo.statusCode < 500)) {
    errorResponse.error.details = errorInfo.details;
  }

  // 记录错误日志
  logError(error, req, errorInfo, requestId);

  // 返回错误响应
  res.status(errorInfo.statusCode).json(errorResponse);
}

/**
 * 错误日志记录
 */
function logError(error, req, errorInfo, requestId) {
  const logData = {
    timestamp: new Date().toISOString(),
    requestId: requestId,
    method: req.method,
    url: req.originalUrl,
    userAgent: req.headers['user-agent'],
    clientIP: req.ip || req.connection.remoteAddress,
    statusCode: errorInfo.statusCode,
    errorType: errorInfo.type,
    errorMessage: errorInfo.message
  };

  // 根据错误严重程度选择日志级别
  if (errorInfo.statusCode >= 500) {
    // 服务器错误 - 记录完整错误信息
    console.error(`[ERROR] ${JSON.stringify(logData)}`, {
      stack: error.stack,
      details: errorInfo.details
    });
  } else if (errorInfo.statusCode >= 400) {
    // 客户端错误 - 记录基本信息
    console.warn(`[WARN] ${JSON.stringify(logData)}`);
  } else {
    // 其他情况
    console.info(`[INFO] ${JSON.stringify(logData)}`);
  }
}

/**
 * 404处理中间件
 */
function notFoundHandler(req, res, next) {
  const error = new ProxyError(
    `Route not found: ${req.originalUrl}`,
    ErrorTypes.CLIENT_ERROR,
    404
  );
  next(error);
}

/**
 * 异步错误捕获包装器
 */
function asyncErrorHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = {
  ErrorTypes,
  ProxyError,
  errorHandler,
  notFoundHandler,
  asyncErrorHandler,
  classifyError
};