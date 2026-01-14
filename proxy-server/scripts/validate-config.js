#!/usr/bin/env node

/**
 * 配置验证脚本
 * 用于验证环境配置的正确性和完整性
 */

const fs = require('fs');
const path = require('path');

// 颜色输出
const colors = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

function log(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function validateConfig() {
  console.log('🔍 开始验证配置...\n');

  // 检查.env文件是否存在
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    log('red', '❌ .env文件不存在');
    log('yellow', '   请运行: cp .env.example .env');
    process.exit(1);
  }

  // 加载配置
  require('dotenv').config();
  
  const config = {
    PORT: process.env.PORT,
    NODE_ENV: process.env.NODE_ENV,
    CORS_ORIGINS: process.env.CORS_ORIGINS,
    BILIBILI_API_BASE: process.env.BILIBILI_API_BASE,
    REQUEST_TIMEOUT: process.env.REQUEST_TIMEOUT,
    RATE_LIMIT_WINDOW_MS: process.env.RATE_LIMIT_WINDOW_MS,
    RATE_LIMIT_MAX_REQUESTS: process.env.RATE_LIMIT_MAX_REQUESTS,
    LOG_LEVEL: process.env.LOG_LEVEL
  };

  let hasErrors = false;
  let hasWarnings = false;

  // 验证必需配置
  console.log('📋 验证必需配置:');
  
  // 端口验证
  if (!config.PORT) {
    log('red', '❌ PORT 未设置');
    hasErrors = true;
  } else {
    const port = parseInt(config.PORT);
    if (isNaN(port) || port < 1 || port > 65535) {
      log('red', `❌ PORT 无效: ${config.PORT}`);
      hasErrors = true;
    } else {
      log('green', `✅ PORT: ${config.PORT}`);
    }
  }

  // 环境验证
  if (!config.NODE_ENV) {
    log('red', '❌ NODE_ENV 未设置');
    hasErrors = true;
  } else if (!['development', 'staging', 'production'].includes(config.NODE_ENV)) {
    log('yellow', `⚠️  NODE_ENV 值可能不正确: ${config.NODE_ENV}`);
    hasWarnings = true;
  } else {
    log('green', `✅ NODE_ENV: ${config.NODE_ENV}`);
  }

  // CORS源验证
  if (!config.CORS_ORIGINS) {
    log('red', '❌ CORS_ORIGINS 未设置');
    hasErrors = true;
  } else {
    const origins = config.CORS_ORIGINS.split(',').map(o => o.trim());
    if (origins.some(origin => origin.includes('your-domain.com'))) {
      log('yellow', '⚠️  CORS_ORIGINS 包含示例域名，请设置实际域名');
      hasWarnings = true;
    } else {
      log('green', `✅ CORS_ORIGINS: ${origins.length} 个域名`);
    }
  }

  // B站API基础URL验证
  if (!config.BILIBILI_API_BASE) {
    log('red', '❌ BILIBILI_API_BASE 未设置');
    hasErrors = true;
  } else if (!config.BILIBILI_API_BASE.startsWith('https://')) {
    log('yellow', '⚠️  BILIBILI_API_BASE 建议使用HTTPS');
    hasWarnings = true;
  } else {
    log('green', `✅ BILIBILI_API_BASE: ${config.BILIBILI_API_BASE}`);
  }

  // 请求超时验证
  if (!config.REQUEST_TIMEOUT) {
    log('yellow', '⚠️  REQUEST_TIMEOUT 未设置，将使用默认值');
    hasWarnings = true;
  } else {
    const timeout = parseInt(config.REQUEST_TIMEOUT);
    if (isNaN(timeout) || timeout < 1000) {
      log('yellow', `⚠️  REQUEST_TIMEOUT 可能过小: ${config.REQUEST_TIMEOUT}ms`);
      hasWarnings = true;
    } else {
      log('green', `✅ REQUEST_TIMEOUT: ${config.REQUEST_TIMEOUT}ms`);
    }
  }

  // 频率限制验证
  if (!config.RATE_LIMIT_WINDOW_MS || !config.RATE_LIMIT_MAX_REQUESTS) {
    log('yellow', '⚠️  频率限制配置不完整');
    hasWarnings = true;
  } else {
    const window = parseInt(config.RATE_LIMIT_WINDOW_MS);
    const maxReq = parseInt(config.RATE_LIMIT_MAX_REQUESTS);
    if (isNaN(window) || isNaN(maxReq)) {
      log('red', '❌ 频率限制配置无效');
      hasErrors = true;
    } else {
      log('green', `✅ 频率限制: ${maxReq}次/${Math.round(window/60000)}分钟`);
    }
  }

  // 日志级别验证
  if (!config.LOG_LEVEL) {
    log('yellow', '⚠️  LOG_LEVEL 未设置，将使用默认值');
    hasWarnings = true;
  } else if (!['error', 'warn', 'info', 'debug'].includes(config.LOG_LEVEL)) {
    log('yellow', `⚠️  LOG_LEVEL 值可能不正确: ${config.LOG_LEVEL}`);
    hasWarnings = true;
  } else {
    log('green', `✅ LOG_LEVEL: ${config.LOG_LEVEL}`);
  }

  console.log('\n📋 验证可选配置:');

  // 检查可选配置
  const optionalConfigs = [
    'ALLOWED_DOMAINS',
    'MAX_REQUEST_SIZE',
    'MAX_URL_LENGTH',
    'HEALTH_CHECK_CACHE_MS',
    'HEALTH_CHECK_TIMEOUT',
    'GRACEFUL_SHUTDOWN_TIMEOUT'
  ];

  optionalConfigs.forEach(key => {
    if (process.env[key]) {
      log('blue', `ℹ️  ${key}: ${process.env[key]}`);
    }
  });

  // 环境特定建议
  console.log('\n📋 环境特定建议:');
  
  if (config.NODE_ENV === 'production') {
    if (config.LOG_LEVEL === 'debug') {
      log('yellow', '⚠️  生产环境建议使用 LOG_LEVEL=warn 或 LOG_LEVEL=error');
      hasWarnings = true;
    }
    
    if (!process.env.ALLOWED_DOMAINS) {
      log('yellow', '⚠️  生产环境建议设置 ALLOWED_DOMAINS 限制访问');
      hasWarnings = true;
    }
  }

  if (config.NODE_ENV === 'development') {
    if (config.LOG_LEVEL === 'error') {
      log('blue', 'ℹ️  开发环境建议使用 LOG_LEVEL=debug 获取详细日志');
    }
  }

  // 安全检查
  console.log('\n🔐 安全检查:');
  
  if (config.CORS_ORIGINS && config.CORS_ORIGINS.includes('*')) {
    log('red', '❌ CORS_ORIGINS 不应使用通配符 "*"');
    hasErrors = true;
  }

  if (process.env.ALLOWED_DOMAINS && process.env.ALLOWED_DOMAINS.includes('*')) {
    log('red', '❌ ALLOWED_DOMAINS 不应使用通配符 "*"');
    hasErrors = true;
  }

  // 总结
  console.log('\n📊 验证结果:');
  
  if (hasErrors) {
    log('red', '❌ 配置验证失败，存在错误需要修复');
    process.exit(1);
  } else if (hasWarnings) {
    log('yellow', '⚠️  配置验证通过，但有警告建议处理');
    console.log('\n💡 建议:');
    console.log('   - 检查警告项并根据需要调整配置');
    console.log('   - 在生产环境部署前再次验证');
    process.exit(0);
  } else {
    log('green', '✅ 配置验证完全通过');
    console.log('\n🎉 配置文件完全正确，可以安全部署！');
    process.exit(0);
  }
}

// 检查是否有dotenv依赖
try {
  require('dotenv');
} catch (error) {
  console.log('❌ 缺少 dotenv 依赖，请运行: npm install dotenv');
  process.exit(1);
}

// 运行验证
validateConfig();