const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

// 配置默认值
const DEFAULT_CONFIG = {
  // 服务器配置
  port: 3001,
  nodeEnv: 'development',
  
  // CORS配置
  corsOrigins: ['http://localhost:5173'],
  
  // B站API配置
  bilibiliApiBase: 'https://api.bilibili.com',
  requestTimeout: 10000,
  
  // 请求大小限制配置
  maxRequestSize: '1mb',
  maxUrlLength: 2048,
  
  // 安全配置
  rateLimitWindowMs: 15 * 60 * 1000, // 15分钟
  rateLimitMaxRequests: 100,
  
  // 域名访问控制（可选）
  allowedDomains: null,
  
  // 日志配置
  logLevel: 'info',
  
  // 健康检查配置
  healthCheckCacheMs: 30000,
  healthCheckTimeout: 5000,
  
  // 进程管理配置
  gracefulShutdownTimeout: 10000
};

/**
 * 加载配置文件
 * @param {string} configPath 配置文件路径
 * @returns {Object} 配置对象
 */
function loadConfigFile(configPath) {
  try {
    if (fs.existsSync(configPath)) {
      const configContent = fs.readFileSync(configPath, 'utf8');
      return JSON.parse(configContent);
    }
  } catch (error) {
    console.warn(`Warning: Failed to load config file ${configPath}: ${error.message}`);
  }
  return {};
}

/**
 * 解析环境变量中的数组值
 * @param {string} value 环境变量值
 * @returns {Array} 解析后的数组
 */
function parseArrayFromEnv(value) {
  if (!value) return null;
  return value.split(',').map(item => item.trim()).filter(item => item.length > 0);
}

/**
 * 安全地解析整数
 * @param {string} value 要解析的值
 * @param {number} defaultValue 默认值
 * @returns {number} 解析后的整数
 */
function safeParseInt(value, defaultValue) {
  if (value === undefined || value === null || value === '') {
    return defaultValue;
  }
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

/**
 * 安全地解析布尔值
 * @param {string} value 要解析的值
 * @param {boolean} defaultValue 默认值
 * @returns {boolean} 解析后的布尔值
 */
function safeParseBool(value, defaultValue) {
  if (value === undefined || value === null || value === '') {
    return defaultValue;
  }
  return value.toLowerCase() === 'true' || value === '1';
}

/**
 * 构建配置对象
 * @param {Object} fileConfig 文件配置
 * @param {Object} envConfig 环境变量配置
 * @param {Object} defaultConfig 默认配置
 * @returns {Object} 最终配置
 */
function buildConfig(fileConfig = {}, envConfig = {}, defaultConfig = DEFAULT_CONFIG) {
  // 配置优先级: 环境变量 > 配置文件 > 默认值
  return {
    // 服务器配置
    port: safeParseInt(envConfig.PORT, fileConfig.port || defaultConfig.port),
    nodeEnv: envConfig.NODE_ENV || fileConfig.nodeEnv || defaultConfig.nodeEnv,
    
    // CORS配置
    corsOrigins: parseArrayFromEnv(envConfig.CORS_ORIGINS) || 
                 fileConfig.corsOrigins || 
                 defaultConfig.corsOrigins,
    
    // B站API配置
    bilibiliApiBase: envConfig.BILIBILI_API_BASE || 
                     fileConfig.bilibiliApiBase || 
                     defaultConfig.bilibiliApiBase,
    requestTimeout: safeParseInt(envConfig.REQUEST_TIMEOUT, 
                                fileConfig.requestTimeout || defaultConfig.requestTimeout),
    
    // 请求大小限制配置
    maxRequestSize: envConfig.MAX_REQUEST_SIZE || 
                    fileConfig.maxRequestSize || 
                    defaultConfig.maxRequestSize,
    maxUrlLength: safeParseInt(envConfig.MAX_URL_LENGTH, 
                              fileConfig.maxUrlLength || defaultConfig.maxUrlLength),
    
    // 安全配置
    rateLimitWindowMs: safeParseInt(envConfig.RATE_LIMIT_WINDOW_MS, 
                                   fileConfig.rateLimitWindowMs || defaultConfig.rateLimitWindowMs),
    rateLimitMaxRequests: safeParseInt(envConfig.RATE_LIMIT_MAX_REQUESTS, 
                                      fileConfig.rateLimitMaxRequests || defaultConfig.rateLimitMaxRequests),
    
    // 域名访问控制（可选）
    allowedDomains: parseArrayFromEnv(envConfig.ALLOWED_DOMAINS) || 
                    fileConfig.allowedDomains || 
                    defaultConfig.allowedDomains,
    
    // 日志配置
    logLevel: envConfig.LOG_LEVEL || fileConfig.logLevel || defaultConfig.logLevel,
    
    // 健康检查配置
    healthCheckCacheMs: safeParseInt(envConfig.HEALTH_CHECK_CACHE_MS, 
                                    fileConfig.healthCheckCacheMs || defaultConfig.healthCheckCacheMs),
    healthCheckTimeout: safeParseInt(envConfig.HEALTH_CHECK_TIMEOUT, 
                                    fileConfig.healthCheckTimeout || defaultConfig.healthCheckTimeout),
    
    // 进程管理配置
    gracefulShutdownTimeout: safeParseInt(envConfig.GRACEFUL_SHUTDOWN_TIMEOUT, 
                                         fileConfig.gracefulShutdownTimeout || defaultConfig.gracefulShutdownTimeout)
  };
}

// 加载环境变量
dotenv.config();

// 尝试加载配置文件
const configFilePaths = [
  path.join(__dirname, '..', 'config.json'),
  path.join(__dirname, '..', `config.${process.env.NODE_ENV || 'development'}.json`),
  path.join(process.cwd(), 'config.json')
];

let fileConfig = {};
for (const configPath of configFilePaths) {
  const loadedConfig = loadConfigFile(configPath);
  if (Object.keys(loadedConfig).length > 0) {
    fileConfig = loadedConfig;
    console.log(`Loaded configuration from: ${configPath}`);
    break;
  }
}

// 构建最终配置
const config = buildConfig(fileConfig, process.env, DEFAULT_CONFIG);

/**
 * 验证配置的有效性
 * @param {Object} config 要验证的配置
 * @returns {Array} 验证错误数组
 */
function validateConfig(config) {
  const errors = [];
  
  // 验证端口 (0 is allowed for tests to use random port)
  if (config.port === undefined || config.port === null || config.port < 0 || config.port > 65535) {
    errors.push('PORT must be a valid port number (0-65535, where 0 means random port)');
  }
  
  // 验证Node环境
  const validEnvs = ['development', 'production', 'test'];
  if (!validEnvs.includes(config.nodeEnv)) {
    errors.push(`NODE_ENV must be one of: ${validEnvs.join(', ')}`);
  }
  
  // 验证B站API基础URL
  if (!config.bilibiliApiBase || !config.bilibiliApiBase.startsWith('http')) {
    errors.push('BILIBILI_API_BASE must be a valid HTTP URL');
  }
  
  // 验证请求超时
  if (config.requestTimeout < 1000 || config.requestTimeout > 60000) {
    errors.push('REQUEST_TIMEOUT must be between 1000 and 60000 milliseconds');
  }
  
  // 验证URL长度限制
  if (config.maxUrlLength < 100 || config.maxUrlLength > 8192) {
    errors.push('MAX_URL_LENGTH must be between 100 and 8192 characters');
  }
  
  // 验证频率限制窗口
  if (config.rateLimitWindowMs < 1000 || config.rateLimitWindowMs > 3600000) {
    errors.push('RATE_LIMIT_WINDOW_MS must be between 1000 and 3600000 milliseconds (1s to 1h)');
  }
  
  // 验证频率限制最大请求数
  if (config.rateLimitMaxRequests < 1 || config.rateLimitMaxRequests > 10000) {
    errors.push('RATE_LIMIT_MAX_REQUESTS must be between 1 and 10000');
  }
  
  // 验证CORS源
  if (!Array.isArray(config.corsOrigins) || config.corsOrigins.length === 0) {
    errors.push('CORS_ORIGINS must be a non-empty array');
  } else {
    config.corsOrigins.forEach((origin, index) => {
      if (typeof origin !== 'string' || origin.trim().length === 0) {
        errors.push(`CORS_ORIGINS[${index}] must be a non-empty string`);
      }
    });
  }
  
  // 验证日志级别
  const validLogLevels = ['error', 'warn', 'info', 'debug'];
  if (!validLogLevels.includes(config.logLevel)) {
    errors.push(`LOG_LEVEL must be one of: ${validLogLevels.join(', ')}`);
  }
  
  // 验证健康检查缓存时间
  if (config.healthCheckCacheMs < 1000 || config.healthCheckCacheMs > 300000) {
    errors.push('HEALTH_CHECK_CACHE_MS must be between 1000 and 300000 milliseconds (1s to 5m)');
  }
  
  // 验证健康检查超时
  if (config.healthCheckTimeout < 1000 || config.healthCheckTimeout > 30000) {
    errors.push('HEALTH_CHECK_TIMEOUT must be between 1000 and 30000 milliseconds (1s to 30s)');
  }
  
  // 验证优雅关闭超时
  if (config.gracefulShutdownTimeout < 1000 || config.gracefulShutdownTimeout > 60000) {
    errors.push('GRACEFUL_SHUTDOWN_TIMEOUT must be between 1000 and 60000 milliseconds (1s to 1m)');
  }
  
  // 验证允许的域名（如果设置了）
  if (config.allowedDomains !== null) {
    if (!Array.isArray(config.allowedDomains)) {
      errors.push('ALLOWED_DOMAINS must be an array or null');
    } else {
      config.allowedDomains.forEach((domain, index) => {
        if (typeof domain !== 'string' || domain.trim().length === 0) {
          errors.push(`ALLOWED_DOMAINS[${index}] must be a non-empty string`);
        }
      });
    }
  }
  
  return errors;
}

/**
 * 打印配置摘要
 * @param {Object} config 配置对象
 */
function printConfigSummary(config) {
  console.log('=== Configuration Summary ===');
  console.log(`Environment: ${config.nodeEnv}`);
  console.log(`Port: ${config.port}`);
  console.log(`CORS Origins: ${config.corsOrigins.length} configured`);
  console.log(`Bilibili API Base: ${config.bilibiliApiBase}`);
  console.log(`Request Timeout: ${config.requestTimeout}ms`);
  console.log(`Rate Limit: ${config.rateLimitMaxRequests} requests per ${config.rateLimitWindowMs}ms`);
  console.log(`Log Level: ${config.logLevel}`);
  console.log(`Domain Restrictions: ${config.allowedDomains ? 'Enabled' : 'Disabled'}`);
  console.log('=============================');
}

// 验证配置
const validationErrors = validateConfig(config);
if (validationErrors.length > 0) {
  console.error('Configuration validation failed:');
  validationErrors.forEach(error => console.error(`  - ${error}`));
  // 在测试环境下不退出进程，让测试框架处理
  if (config.nodeEnv !== 'test') {
    process.exit(1);
  }
}

// 在非测试环境下打印配置摘要
if (config.nodeEnv !== 'test') {
  printConfigSummary(config);
}

// 导出配置和相关函数
module.exports = {
  ...config,
  DEFAULT_CONFIG,
  validateConfig,
  buildConfig,
  printConfigSummary,
  safeParseInt,
  safeParseBool,
  parseArrayFromEnv
};