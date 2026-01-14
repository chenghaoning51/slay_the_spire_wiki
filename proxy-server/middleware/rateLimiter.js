const rateLimit = require('express-rate-limit');
const config = require('../config');
const { ProxyError, ErrorTypes } = require('./errorHandler');

/**
 * 基础请求频率限制中间件
 * 限制每个IP在指定时间窗口内的请求数量
 */
const basicRateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs, // 时间窗口
  max: config.rateLimitMaxRequests, // 最大请求数
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: `Too many requests from this IP, please try again later. Limit: ${config.rateLimitMaxRequests} requests per ${Math.floor(config.rateLimitWindowMs / 60000)} minutes`,
      timestamp: new Date().toISOString(),
      retryAfter: Math.ceil(config.rateLimitWindowMs / 1000)
    }
  },
  standardHeaders: true, // 返回标准的 `RateLimit-*` 头
  legacyHeaders: false, // 禁用 `X-RateLimit-*` 头
  // 自定义键生成器 - 基于IP地址
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress || 'unknown';
  },
  // 跳过成功的请求计数（可选）
  skipSuccessfulRequests: false,
  // 跳过失败的请求计数（可选）
  skipFailedRequests: false,
  // 自定义处理器
  handler: (req, res, next) => {
    const error = new ProxyError(
      `Rate limit exceeded. Maximum ${config.rateLimitMaxRequests} requests per ${Math.floor(config.rateLimitWindowMs / 60000)} minutes`,
      ErrorTypes.RATE_LIMIT_ERROR,
      429,
      {
        limit: config.rateLimitMaxRequests,
        windowMs: config.rateLimitWindowMs,
        retryAfter: Math.ceil(config.rateLimitWindowMs / 1000)
      }
    );
    next(error);
  }
});

/**
 * API端点特定的频率限制
 * 对不同的API端点应用不同的限制策略
 */
const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1分钟
  max: 30, // 每分钟最多30个API请求
  message: {
    error: {
      code: 'API_RATE_LIMIT_EXCEEDED',
      message: 'Too many API requests, please slow down. Limit: 30 requests per minute',
      timestamp: new Date().toISOString(),
      retryAfter: 60
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // 基于IP和用户代理的组合键
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    return `${ip}:${Buffer.from(userAgent).toString('base64').slice(0, 10)}`;
  },
  handler: (req, res, next) => {
    const error = new ProxyError(
      'API rate limit exceeded. Maximum 30 requests per minute',
      ErrorTypes.RATE_LIMIT_ERROR,
      429,
      {
        limit: 30,
        windowMs: 60 * 1000,
        retryAfter: 60
      }
    );
    next(error);
  }
});

/**
 * 域名访问控制中间件
 * 可选功能：限制只允许特定域名的请求
 */
const domainAccessControl = (req, res, next) => {
  // 检查是否启用域名访问控制
  const allowedDomains = process.env.ALLOWED_DOMAINS;
  if (!allowedDomains) {
    // 如果未配置，则跳过检查
    return next();
  }

  const allowedDomainList = allowedDomains.split(',').map(domain => domain.trim().toLowerCase());
  
  // 获取请求来源
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  
  // 检查Origin头
  if (origin) {
    try {
      const originUrl = new URL(origin);
      const originDomain = originUrl.hostname.toLowerCase();
      
      if (allowedDomainList.includes(originDomain) || 
          allowedDomainList.some(domain => originDomain.endsWith('.' + domain))) {
        return next();
      }
    } catch (e) {
      // Origin格式无效
    }
  }
  
  // 检查Referer头（作为备用）
  if (referer) {
    try {
      const refererUrl = new URL(referer);
      const refererDomain = refererUrl.hostname.toLowerCase();
      
      if (allowedDomainList.includes(refererDomain) || 
          allowedDomainList.some(domain => refererDomain.endsWith('.' + domain))) {
        return next();
      }
    } catch (e) {
      // Referer格式无效
    }
  }
  
  // 如果没有有效的Origin或Referer，或者都不在允许列表中
  const error = new ProxyError(
    'Access denied. Request from unauthorized domain',
    ErrorTypes.CLIENT_ERROR,
    403,
    {
      allowedDomains: allowedDomainList,
      requestOrigin: origin,
      requestReferer: referer
    }
  );
  
  next(error);
};

/**
 * 健康检查端点的特殊频率限制
 * 更宽松的限制，避免监控系统被限制
 */
const healthCheckRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1分钟
  max: 60, // 每分钟最多60次健康检查
  message: {
    error: {
      code: 'HEALTH_CHECK_RATE_LIMIT_EXCEEDED',
      message: 'Too many health check requests',
      timestamp: new Date().toISOString(),
      retryAfter: 60
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // 跳过来自本地的健康检查
    const ip = req.ip || req.connection.remoteAddress;
    return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
  }
});

/**
 * 创建自定义频率限制器
 * 允许根据不同需求创建定制的限制器
 */
function createCustomRateLimiter(options = {}) {
  const defaultOptions = {
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 100, // 最大请求数
    message: 'Too many requests',
    standardHeaders: true,
    legacyHeaders: false
  };
  
  const finalOptions = { ...defaultOptions, ...options };
  
  return rateLimit(finalOptions);
}

module.exports = {
  basicRateLimiter,
  apiRateLimiter,
  domainAccessControl,
  healthCheckRateLimiter,
  createCustomRateLimiter
};