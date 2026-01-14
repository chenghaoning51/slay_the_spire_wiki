const express = require('express');
const axios = require('axios');
const config = require('../config');

const router = express.Router();

// 缓存上游API状态检查结果，避免频繁请求
let lastApiCheck = {
  timestamp: 0,
  status: 'unknown',
  responseTime: 0
};

/**
 * 检查B站API的可用性
 * @returns {Promise<{status: string, responseTime: number}>}
 */
async function checkBilibiliApiStatus() {
  const now = Date.now();
  
  // 如果缓存未过期，返回缓存结果
  if (now - lastApiCheck.timestamp < config.healthCheckCacheMs) {
    return {
      status: lastApiCheck.status,
      responseTime: lastApiCheck.responseTime
    };
  }

  try {
    const startTime = Date.now();
    
    // 使用一个轻量级的API端点进行健康检查
    const response = await axios.get(`${config.bilibiliApiBase}/x/web-interface/nav`, {
      timeout: config.healthCheckTimeout,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    const responseTime = Date.now() - startTime;
    
    const result = {
      status: response.status === 200 ? 'reachable' : 'unreachable',
      responseTime
    };
    
    // 更新缓存
    lastApiCheck = {
      timestamp: now,
      ...result
    };
    
    return result;
  } catch (error) {
    const responseTime = Date.now() - Date.now();
    const result = {
      status: 'unreachable',
      responseTime: 0,
      error: error.message
    };
    
    // 更新缓存
    lastApiCheck = {
      timestamp: now,
      ...result
    };
    
    return result;
  }
}

/**
 * 获取系统内存使用情况
 * @returns {Object} 内存使用信息
 */
function getMemoryUsage() {
  const memUsage = process.memoryUsage();
  return {
    used: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
    total: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
    rss: Math.round(memUsage.rss / 1024 / 1024), // MB
    external: Math.round(memUsage.external / 1024 / 1024), // MB
    usagePercentage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100)
  };
}

/**
 * 获取系统运行时间信息
 * @returns {Object} 运行时间信息
 */
function getUptimeInfo() {
  const uptimeSeconds = process.uptime();
  const hours = Math.floor(uptimeSeconds / 3600);
  const minutes = Math.floor((uptimeSeconds % 3600) / 60);
  const seconds = Math.floor(uptimeSeconds % 60);
  
  return {
    seconds: uptimeSeconds,
    formatted: `${hours}h ${minutes}m ${seconds}s`,
    startTime: new Date(Date.now() - uptimeSeconds * 1000).toISOString()
  };
}

/**
 * 确定整体健康状态
 * @param {Object} memoryUsage 内存使用情况
 * @param {Object} apiStatus API状态
 * @returns {string} 健康状态
 */
function determineOverallStatus(memoryUsage, apiStatus) {
  // 如果内存使用超过90%，认为不健康
  if (memoryUsage.usagePercentage > 90) {
    return 'unhealthy';
  }
  
  // 如果上游API不可达，认为部分健康
  if (apiStatus.status === 'unreachable') {
    return 'degraded';
  }
  
  return 'healthy';
}

// 健康检查端点
router.get('/', async (req, res) => {
  try {
    const memoryUsage = getMemoryUsage();
    const uptimeInfo = getUptimeInfo();
    const apiStatus = await checkBilibiliApiStatus();
    const overallStatus = determineOverallStatus(memoryUsage, apiStatus);
    
    const healthData = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: uptimeInfo,
      version: require('../package.json').version,
      environment: config.nodeEnv,
      memoryUsage,
      bilibiliApiStatus: apiStatus,
      configuration: {
        port: config.port,
        corsOrigins: config.corsOrigins.length,
        requestTimeout: config.requestTimeout,
        rateLimitEnabled: true
      }
    };
    
    // 根据健康状态设置HTTP状态码
    const statusCode = overallStatus === 'healthy' ? 200 : 
                      overallStatus === 'degraded' ? 200 : 503;
    
    res.status(statusCode).json(healthData);
  } catch (error) {
    // 健康检查本身出错
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: 'Health check failed',
      details: error.message
    });
  }
});

// 简化的健康检查端点（用于负载均衡器等）
router.get('/simple', (req, res) => {
  const memoryUsage = getMemoryUsage();
  
  if (memoryUsage.usagePercentage > 90) {
    return res.status(503).json({ status: 'unhealthy' });
  }
  
  res.json({ status: 'healthy' });
});

// 就绪检查端点（检查服务是否准备好接收流量）
router.get('/ready', async (req, res) => {
  try {
    const apiStatus = await checkBilibiliApiStatus();
    
    if (apiStatus.status === 'unreachable') {
      return res.status(503).json({
        status: 'not_ready',
        reason: 'Upstream API unreachable'
      });
    }
    
    res.json({ status: 'ready' });
  } catch (error) {
    res.status(503).json({
      status: 'not_ready',
      reason: 'Readiness check failed',
      error: error.message
    });
  }
});

// 存活检查端点（检查服务是否还活着）
router.get('/live', (req, res) => {
  res.json({
    status: 'alive',
    timestamp: new Date().toISOString(),
    pid: process.pid
  });
});

module.exports = router;