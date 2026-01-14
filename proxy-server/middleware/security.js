const config = require('../config');
const { ProxyError, ErrorTypes } = require('./errorHandler');

/**
 * 请求超时中间件
 * 为每个请求设置超时限制
 */
const requestTimeoutMiddleware = (req, res, next) => {
  // 设置请求超时
  const timeout = setTimeout(() => {
    if (!res.headersSent) {
      const error = new ProxyError(
        'Request timeout - the request took too long to process',
        ErrorTypes.TIMEOUT,
        408
      );
      next(error);
    }
  }, config.requestTimeout);

  // 清理超时定时器
  const originalEnd = res.end;
  res.end = function(...args) {
    clearTimeout(timeout);
    originalEnd.apply(this, args);
  };

  // 监听连接关闭事件
  req.on('close', () => {
    clearTimeout(timeout);
  });

  next();
};

/**
 * URL长度限制中间件
 * 检查请求URL是否超过最大长度限制
 */
const urlLengthLimitMiddleware = (req, res, next) => {
  const fullUrl = req.protocol + '://' + req.get('host') + req.originalUrl;
  
  if (fullUrl.length > config.maxUrlLength) {
    const error = new ProxyError(
      `Request URL too long. Maximum allowed length is ${config.maxUrlLength} characters`,
      ErrorTypes.CLIENT_ERROR,
      414
    );
    return next(error);
  }
  
  next();
};

/**
 * 请求体大小验证中间件
 * 在请求解析后验证请求体大小
 */
const requestSizeValidationMiddleware = (req, res, next) => {
  // 检查Content-Length头
  const contentLength = parseInt(req.get('Content-Length') || '0');
  const maxSizeBytes = parseRequestSize(config.maxRequestSize);
  
  if (contentLength > maxSizeBytes) {
    const error = new ProxyError(
      `Request body too large. Maximum allowed size is ${config.maxRequestSize}`,
      ErrorTypes.CLIENT_ERROR,
      413
    );
    return next(error);
  }
  
  // 如果有请求体，进一步验证实际大小
  if (req.body) {
    const bodySize = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
    if (bodySize > maxSizeBytes) {
      const error = new ProxyError(
        `Request body too large. Maximum allowed size is ${config.maxRequestSize}`,
        ErrorTypes.CLIENT_ERROR,
        413
      );
      return next(error);
    }
  }
  
  next();
};

/**
 * 解析请求大小字符串为字节数
 * 支持格式: '1mb', '500kb', '1024b'
 */
function parseRequestSize(sizeStr) {
  if (typeof sizeStr === 'number') {
    return sizeStr;
  }
  
  const match = sizeStr.toLowerCase().match(/^(\d+(?:\.\d+)?)(b|kb|mb|gb)?$/);
  if (!match) {
    throw new Error(`Invalid request size format: ${sizeStr}`);
  }
  
  const value = parseFloat(match[1]);
  const unit = match[2] || 'b';
  
  const multipliers = {
    'b': 1,
    'kb': 1024,
    'mb': 1024 * 1024,
    'gb': 1024 * 1024 * 1024
  };
  
  return Math.floor(value * multipliers[unit]);
}

/**
 * 组合的安全中间件
 * 包含所有请求安全检查
 */
const securityMiddleware = [
  urlLengthLimitMiddleware,
  requestTimeoutMiddleware,
  requestSizeValidationMiddleware
];

module.exports = {
  requestTimeoutMiddleware,
  urlLengthLimitMiddleware,
  requestSizeValidationMiddleware,
  securityMiddleware,
  parseRequestSize
};