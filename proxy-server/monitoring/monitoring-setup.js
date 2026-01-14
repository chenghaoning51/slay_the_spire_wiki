/**
 * 监控和告警配置脚本
 * 设置服务器性能监控、错误日志告警、健康检查验证
 * 需求: 6.4, 8.4
 */

const fs = require('fs');
const path = require('path');
const axios = require('axios');
const config = require('../config');

/**
 * 监控配置类
 */
class MonitoringSetup {
  constructor() {
    this.monitoringConfig = {
      // 健康检查配置
      healthCheck: {
        enabled: true,
        interval: 30000, // 30秒检查一次
        endpoints: [
          '/health',
          '/health/simple',
          '/health/ready',
          '/health/live'
        ],
        timeout: 5000,
        retries: 3
      },
      
      // 性能监控配置
      performance: {
        enabled: true,
        interval: 60000, // 1分钟收集一次
        metrics: [
          'cpu_usage',
          'memory_usage',
          'response_time',
          'request_count',
          'error_rate'
        ],
        thresholds: {
          cpu_usage: 80, // CPU使用率超过80%告警
          memory_usage: 85, // 内存使用率超过85%告警
          response_time: 5000, // 响应时间超过5秒告警
          error_rate: 10 // 错误率超过10%告警
        }
      },
      
      // 错误日志告警配置
      alerting: {
        enabled: true,
        logFile: path.join(__dirname, '../logs/error.log'),
        patterns: [
          {
            name: 'server_error',
            pattern: /\[ERROR\]/,
            threshold: 5, // 5分钟内超过5个错误告警
            window: 300000 // 5分钟窗口
          },
          {
            name: 'upstream_error',
            pattern: /UPSTREAM_ERROR/,
            threshold: 10, // 5分钟内超过10个上游错误告警
            window: 300000
          },
          {
            name: 'rate_limit_exceeded',
            pattern: /Too Many Requests/,
            threshold: 20, // 5分钟内超过20个限流告警
            window: 300000
          }
        ]
      },
      
      // 通知配置
      notifications: {
        enabled: true,
        channels: [
          {
            type: 'console',
            enabled: true
          },
          {
            type: 'file',
            enabled: true,
            path: path.join(__dirname, '../logs/alerts.log')
          },
          {
            type: 'webhook',
            enabled: false,
            url: process.env.ALERT_WEBHOOK_URL || '',
            timeout: 5000
          }
        ]
      }
    };
    
    this.metrics = {
      requests: {
        total: 0,
        errors: 0,
        responseTimes: []
      },
      system: {
        startTime: Date.now(),
        lastCheck: Date.now()
      },
      alerts: []
    };
    
    this.intervals = [];
  }

  /**
   * 启动监控系统
   */
  start() {
    console.log('🔍 启动监控系统...');
    
    if (this.monitoringConfig.healthCheck.enabled) {
      this.startHealthChecks();
    }
    
    if (this.monitoringConfig.performance.enabled) {
      this.startPerformanceMonitoring();
    }
    
    if (this.monitoringConfig.alerting.enabled) {
      this.startErrorLogMonitoring();
    }
    
    // 设置优雅关闭
    process.on('SIGTERM', () => this.stop());
    process.on('SIGINT', () => this.stop());
    
    console.log('✅ 监控系统已启动');
  }

  /**
   * 停止监控系统
   */
  stop() {
    console.log('🛑 停止监控系统...');
    
    this.intervals.forEach(interval => clearInterval(interval));
    this.intervals = [];
    
    console.log('✅ 监控系统已停止');
  }

  /**
   * 启动健康检查监控
   */
  startHealthChecks() {
    const { interval, endpoints, timeout, retries } = this.monitoringConfig.healthCheck;
    
    console.log(`🏥 启动健康检查监控 (间隔: ${interval}ms)`);
    
    const healthCheckInterval = setInterval(async () => {
      for (const endpoint of endpoints) {
        await this.checkEndpointHealth(endpoint, timeout, retries);
      }
    }, interval);
    
    this.intervals.push(healthCheckInterval);
  }

  /**
   * 检查单个端点健康状态
   */
  async checkEndpointHealth(endpoint, timeout, retries) {
    const url = `http://localhost:${config.port}${endpoint}`;
    let lastError = null;
    
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const startTime = Date.now();
        const response = await axios.get(url, { timeout });
        const responseTime = Date.now() - startTime;
        
        // 记录成功的健康检查
        this.recordHealthCheck(endpoint, true, response.status, responseTime);
        return;
      } catch (error) {
        lastError = error;
        
        if (attempt < retries - 1) {
          // 等待后重试
          await this.delay(1000);
        }
      }
    }
    
    // 所有重试都失败了
    this.recordHealthCheck(endpoint, false, lastError.response?.status || 0, 0, lastError.message);
    this.sendAlert('health_check_failed', {
      endpoint,
      error: lastError.message,
      retries
    });
  }

  /**
   * 记录健康检查结果
   */
  recordHealthCheck(endpoint, success, statusCode, responseTime, error = null) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      endpoint,
      success,
      statusCode,
      responseTime,
      error
    };
    
    if (success) {
      console.log(`✅ 健康检查通过: ${endpoint} (${statusCode}, ${responseTime}ms)`);
    } else {
      console.error(`❌ 健康检查失败: ${endpoint} - ${error}`);
    }
    
    // 写入监控日志
    this.writeMonitoringLog('health_check', logEntry);
  }

  /**
   * 启动性能监控
   */
  startPerformanceMonitoring() {
    const { interval } = this.monitoringConfig.performance;
    
    console.log(`📊 启动性能监控 (间隔: ${interval}ms)`);
    
    const performanceInterval = setInterval(() => {
      this.collectPerformanceMetrics();
    }, interval);
    
    this.intervals.push(performanceInterval);
  }

  /**
   * 收集性能指标
   */
  collectPerformanceMetrics() {
    const memUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();
    const uptime = process.uptime();
    
    const metrics = {
      timestamp: new Date().toISOString(),
      memory: {
        used: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
        total: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
        usage_percent: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100)
      },
      cpu: {
        user: cpuUsage.user,
        system: cpuUsage.system
      },
      uptime: Math.round(uptime),
      requests: {
        total: this.metrics.requests.total,
        errors: this.metrics.requests.errors,
        error_rate: this.metrics.requests.total > 0 
          ? Math.round((this.metrics.requests.errors / this.metrics.requests.total) * 100) 
          : 0
      }
    };
    
    // 检查阈值并发送告警
    this.checkPerformanceThresholds(metrics);
    
    // 记录性能指标
    this.writeMonitoringLog('performance', metrics);
    
    console.log(`📊 性能指标: 内存 ${metrics.memory.usage_percent}%, 请求 ${metrics.requests.total}, 错误率 ${metrics.requests.error_rate}%`);
  }

  /**
   * 检查性能阈值
   */
  checkPerformanceThresholds(metrics) {
    const { thresholds } = this.monitoringConfig.performance;
    
    // 检查内存使用率
    if (metrics.memory.usage_percent > thresholds.memory_usage) {
      this.sendAlert('high_memory_usage', {
        current: metrics.memory.usage_percent,
        threshold: thresholds.memory_usage,
        used: metrics.memory.used,
        total: metrics.memory.total
      });
    }
    
    // 检查错误率
    if (metrics.requests.error_rate > thresholds.error_rate) {
      this.sendAlert('high_error_rate', {
        current: metrics.requests.error_rate,
        threshold: thresholds.error_rate,
        total_requests: metrics.requests.total,
        error_requests: metrics.requests.errors
      });
    }
  }

  /**
   * 启动错误日志监控
   */
  startErrorLogMonitoring() {
    console.log('📋 启动错误日志监控...');
    
    // 监控错误模式
    this.monitoringConfig.alerting.patterns.forEach(pattern => {
      this.startPatternMonitoring(pattern);
    });
  }

  /**
   * 监控特定错误模式
   */
  startPatternMonitoring(patternConfig) {
    const { name, pattern, threshold, window } = patternConfig;
    const occurrences = [];
    
    console.log(`🔍 监控错误模式: ${name}`);
    
    // 模拟日志监控 (在实际环境中，这里会监控真实的日志文件)
    const patternInterval = setInterval(() => {
      // 清理过期的记录
      const now = Date.now();
      const validOccurrences = occurrences.filter(time => now - time < window);
      occurrences.length = 0;
      occurrences.push(...validOccurrences);
      
      // 检查是否超过阈值
      if (occurrences.length > threshold) {
        this.sendAlert('error_pattern_threshold_exceeded', {
          pattern: name,
          occurrences: occurrences.length,
          threshold,
          window: window / 1000 // 转换为秒
        });
        
        // 重置计数器以避免重复告警
        occurrences.length = 0;
      }
    }, 60000); // 每分钟检查一次
    
    this.intervals.push(patternInterval);
  }

  /**
   * 发送告警
   */
  async sendAlert(type, data) {
    const alert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      timestamp: new Date().toISOString(),
      severity: this.getAlertSeverity(type),
      data,
      message: this.formatAlertMessage(type, data)
    };
    
    this.metrics.alerts.push(alert);
    
    // 发送到各个通知渠道
    for (const channel of this.monitoringConfig.notifications.channels) {
      if (channel.enabled) {
        await this.sendToChannel(channel, alert);
      }
    }
  }

  /**
   * 获取告警严重程度
   */
  getAlertSeverity(type) {
    const severityMap = {
      'health_check_failed': 'critical',
      'high_memory_usage': 'warning',
      'high_error_rate': 'critical',
      'error_pattern_threshold_exceeded': 'warning'
    };
    
    return severityMap[type] || 'info';
  }

  /**
   * 格式化告警消息
   */
  formatAlertMessage(type, data) {
    switch (type) {
      case 'health_check_failed':
        return `健康检查失败: ${data.endpoint} - ${data.error}`;
      case 'high_memory_usage':
        return `内存使用率过高: ${data.current}% (阈值: ${data.threshold}%)`;
      case 'high_error_rate':
        return `错误率过高: ${data.current}% (阈值: ${data.threshold}%)`;
      case 'error_pattern_threshold_exceeded':
        return `错误模式超过阈值: ${data.pattern} - ${data.occurrences}次 (阈值: ${data.threshold}次/${data.window}秒)`;
      default:
        return `未知告警类型: ${type}`;
    }
  }

  /**
   * 发送告警到指定渠道
   */
  async sendToChannel(channel, alert) {
    try {
      switch (channel.type) {
        case 'console':
          this.sendToConsole(alert);
          break;
        case 'file':
          await this.sendToFile(channel, alert);
          break;
        case 'webhook':
          await this.sendToWebhook(channel, alert);
          break;
      }
    } catch (error) {
      console.error(`发送告警到 ${channel.type} 失败:`, error.message);
    }
  }

  /**
   * 发送告警到控制台
   */
  sendToConsole(alert) {
    const icon = alert.severity === 'critical' ? '🚨' : 
                 alert.severity === 'warning' ? '⚠️' : 'ℹ️';
    
    console.log(`${icon} [${alert.severity.toUpperCase()}] ${alert.message}`);
  }

  /**
   * 发送告警到文件
   */
  async sendToFile(channel, alert) {
    const logEntry = `${alert.timestamp} [${alert.severity.toUpperCase()}] ${alert.type}: ${alert.message}\n`;
    
    // 确保日志目录存在
    const logDir = path.dirname(channel.path);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    
    fs.appendFileSync(channel.path, logEntry);
  }

  /**
   * 发送告警到Webhook
   */
  async sendToWebhook(channel, alert) {
    if (!channel.url) {
      return;
    }
    
    const payload = {
      alert_id: alert.id,
      type: alert.type,
      severity: alert.severity,
      timestamp: alert.timestamp,
      message: alert.message,
      data: alert.data,
      service: 'cors-proxy-server',
      environment: config.nodeEnv
    };
    
    await axios.post(channel.url, payload, {
      timeout: channel.timeout || 5000,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'CORS-Proxy-Monitor/1.0'
      }
    });
  }

  /**
   * 写入监控日志
   */
  writeMonitoringLog(type, data) {
    const logDir = path.join(__dirname, '../logs');
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    
    const logFile = path.join(logDir, `monitoring-${type}.log`);
    const logEntry = `${JSON.stringify(data)}\n`;
    
    fs.appendFileSync(logFile, logEntry);
  }

  /**
   * 记录请求指标
   */
  recordRequest(success = true, responseTime = 0) {
    this.metrics.requests.total++;
    
    if (!success) {
      this.metrics.requests.errors++;
    }
    
    if (responseTime > 0) {
      this.metrics.requests.responseTimes.push(responseTime);
      
      // 保持最近1000个响应时间记录
      if (this.metrics.requests.responseTimes.length > 1000) {
        this.metrics.requests.responseTimes.shift();
      }
    }
  }

  /**
   * 获取监控状态
   */
  getStatus() {
    return {
      monitoring: {
        enabled: true,
        uptime: Date.now() - this.metrics.system.startTime,
        last_check: this.metrics.system.lastCheck
      },
      metrics: {
        requests: this.metrics.requests,
        alerts: {
          total: this.metrics.alerts.length,
          recent: this.metrics.alerts.slice(-10) // 最近10个告警
        }
      },
      config: this.monitoringConfig
    };
  }

  /**
   * 延迟函数
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// 导出监控类
module.exports = MonitoringSetup;

// 如果直接运行此文件，启动监控
if (require.main === module) {
  const monitoring = new MonitoringSetup();
  monitoring.start();
  
  // 保持进程运行
  process.on('SIGINT', () => {
    monitoring.stop();
    process.exit(0);
  });
}