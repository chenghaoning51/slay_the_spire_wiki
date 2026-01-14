const cors = require('cors');
const config = require('../config');

/**
 * CORS中间件配置
 * 处理跨域请求和预检请求
 */
const corsOptions = {
  // 允许的源
  origin: (origin, callback) => {
    // 允许没有origin的请求（如移动应用、Postman等）
    if (!origin) return callback(null, true);
    
    // 检查origin是否在允许列表中
    if (config.corsOrigins.includes(origin) || config.corsOrigins.includes('*')) {
      callback(null, true);
    } else {
      callback(new Error(`Origin ${origin} not allowed by CORS policy`));
    }
  },
  
  // 允许的HTTP方法
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  
  // 允许的请求头
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'User-Agent',
    'X-Request-ID'
  ],
  
  // 允许的响应头
  exposedHeaders: [
    'X-Total-Count',
    'X-Request-ID'
  ],
  
  // 是否允许携带凭证
  credentials: false,
  
  // 预检请求缓存时间（24小时）
  maxAge: 86400,
  
  // 预检请求成功状态码
  optionsSuccessStatus: 200
};

/**
 * 创建CORS中间件
 */
const corsMiddleware = cors(corsOptions);

/**
 * 自定义CORS错误处理
 */
const corsErrorHandler = (error, req, res, next) => {
  if (error && error.message && error.message.includes('CORS policy')) {
    return res.status(403).json({
      error: {
        code: 'CORS_ERROR',
        message: error.message,
        timestamp: new Date().toISOString(),
        requestId: req.headers['x-request-id'] || 'unknown'
      }
    });
  }
  next(error);
};

/**
 * 手动处理OPTIONS预检请求（作为备用方案）
 */
const handlePreflight = (req, res, next) => {
  if (req.method === 'OPTIONS') {
    const origin = req.headers.origin;
    
    // 检查origin是否被允许
    if (origin && (config.corsOrigins.includes(origin) || config.corsOrigins.includes('*'))) {
      res.header('Access-Control-Allow-Origin', origin);
      res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.header('Access-Control-Allow-Headers', corsOptions.allowedHeaders.join(', '));
      res.header('Access-Control-Max-Age', '86400');
      res.header('Access-Control-Allow-Credentials', 'false');
      
      return res.status(200).end();
    } else {
      return res.status(403).json({
        error: {
          code: 'CORS_ERROR',
          message: `Origin ${origin} not allowed by CORS policy`,
          timestamp: new Date().toISOString()
        }
      });
    }
  }
  next();
};

module.exports = {
  corsMiddleware,
  corsErrorHandler,
  handlePreflight,
  corsOptions
};