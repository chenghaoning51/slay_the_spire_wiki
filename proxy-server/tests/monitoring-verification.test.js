/**
 * 监控和告警功能验证测试
 * 验证监控系统、健康检查端点、错误日志告警功能
 * 需求: 6.4, 8.4
 */

const request = require('supertest');
const app = require('../server');
const MonitoringSetup = require('../monitoring/monitoring-setup');
const fs = require('fs');
const path = require('path');

describe('Monitoring and Alerting Verification Tests', () => {
  let monitoring;
  
  beforeAll(() => {
    // 创建监控实例但不启动（避免干扰测试）
    monitoring = new MonitoringSetup();
  });
  
  afterAll(() => {
    if (monitoring) {
      monitoring.stop();
    }
  });

  describe('Task 13.2: 监控和告警配置', () => {
    /**
     * 验证1: 健康检查端点工作正常
     * 确保所有健康检查端点都能正常响应
     */
    describe('Health Check Endpoints', () => {
      it('should provide comprehensive health information at /health', async () => {
        const response = await request(app)
          .get('/health');

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('status');
        expect(response.body).toHaveProperty('timestamp');
        expect(response.body).toHaveProperty('uptime');
        expect(response.body).toHaveProperty('memoryUsage');
        expect(response.body).toHaveProperty('bilibiliApiStatus');
        expect(response.body).toHaveProperty('configuration');

        // 验证状态值
        expect(['healthy', 'degraded', 'unhealthy']).toContain(response.body.status);
        
        // 验证内存使用信息
        expect(response.body.memoryUsage).toHaveProperty('used');
        expect(response.body.memoryUsage).toHaveProperty('total');
        expect(response.body.memoryUsage).toHaveProperty('usagePercentage');
        
        // 验证运行时间信息
        expect(response.body.uptime).toHaveProperty('seconds');
        expect(response.body.uptime).toHaveProperty('formatted');
        
        // 验证配置信息
        expect(response.body.configuration).toHaveProperty('port');
        expect(response.body.configuration).toHaveProperty('corsOrigins');
      });

      it('should provide simple health status at /health/simple', async () => {
        const response = await request(app)
          .get('/health/simple');

        expect([200, 503]).toContain(response.status);
        expect(response.body).toHaveProperty('status');
        expect(['healthy', 'unhealthy']).toContain(response.body.status);
      });

      it('should provide readiness status at /health/ready', async () => {
        const response = await request(app)
          .get('/health/ready');

        expect([200, 503]).toContain(response.status);
        expect(response.body).toHaveProperty('status');
        expect(['ready', 'not_ready']).toContain(response.body.status);
      });

      it('should provide liveness status at /health/live', async () => {
        const response = await request(app)
          .get('/health/live');

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('status', 'alive');
        expect(response.body).toHaveProperty('timestamp');
        expect(response.body).toHaveProperty('pid');
        expect(typeof response.body.pid).toBe('number');
      });

      it('should include proper response times in health checks', async () => {
        const startTime = Date.now();
        const response = await request(app)
          .get('/health');
        const responseTime = Date.now() - startTime;

        expect(response.status).toBe(200);
        expect(responseTime).toBeLessThan(5000); // 应该在5秒内响应
      });
    });

    /**
     * 验证2: 监控系统配置正确
     * 确保监控系统能够正确初始化和配置
     */
    describe('Monitoring System Configuration', () => {
      it('should initialize monitoring system with correct configuration', () => {
        expect(monitoring).toBeDefined();
        expect(monitoring.monitoringConfig).toBeDefined();
        expect(monitoring.monitoringConfig.healthCheck).toBeDefined();
        expect(monitoring.monitoringConfig.performance).toBeDefined();
        expect(monitoring.monitoringConfig.alerting).toBeDefined();
        expect(monitoring.monitoringConfig.notifications).toBeDefined();
      });

      it('should have correct health check configuration', () => {
        const healthConfig = monitoring.monitoringConfig.healthCheck;
        
        expect(healthConfig.enabled).toBe(true);
        expect(healthConfig.interval).toBeGreaterThan(0);
        expect(healthConfig.endpoints).toBeInstanceOf(Array);
        expect(healthConfig.endpoints).toContain('/health');
        expect(healthConfig.endpoints).toContain('/health/simple');
        expect(healthConfig.endpoints).toContain('/health/ready');
        expect(healthConfig.endpoints).toContain('/health/live');
        expect(healthConfig.timeout).toBeGreaterThan(0);
        expect(healthConfig.retries).toBeGreaterThan(0);
      });

      it('should have correct performance monitoring configuration', () => {
        const perfConfig = monitoring.monitoringConfig.performance;
        
        expect(perfConfig.enabled).toBe(true);
        expect(perfConfig.interval).toBeGreaterThan(0);
        expect(perfConfig.metrics).toBeInstanceOf(Array);
        expect(perfConfig.metrics).toContain('memory_usage');
        expect(perfConfig.metrics).toContain('response_time');
        expect(perfConfig.thresholds).toBeDefined();
        expect(perfConfig.thresholds.memory_usage).toBeGreaterThan(0);
        expect(perfConfig.thresholds.response_time).toBeGreaterThan(0);
      });

      it('should have correct alerting configuration', () => {
        const alertConfig = monitoring.monitoringConfig.alerting;
        
        expect(alertConfig.enabled).toBe(true);
        expect(alertConfig.patterns).toBeInstanceOf(Array);
        expect(alertConfig.patterns.length).toBeGreaterThan(0);
        
        // 检查错误模式配置
        const serverErrorPattern = alertConfig.patterns.find(p => p.name === 'server_error');
        expect(serverErrorPattern).toBeDefined();
        expect(serverErrorPattern.pattern).toBeInstanceOf(RegExp);
        expect(serverErrorPattern.threshold).toBeGreaterThan(0);
        expect(serverErrorPattern.window).toBeGreaterThan(0);
      });

      it('should have correct notification configuration', () => {
        const notifConfig = monitoring.monitoringConfig.notifications;
        
        expect(notifConfig.enabled).toBe(true);
        expect(notifConfig.channels).toBeInstanceOf(Array);
        expect(notifConfig.channels.length).toBeGreaterThan(0);
        
        // 检查控制台通知渠道
        const consoleChannel = notifConfig.channels.find(c => c.type === 'console');
        expect(consoleChannel).toBeDefined();
        expect(consoleChannel.enabled).toBe(true);
        
        // 检查文件通知渠道
        const fileChannel = notifConfig.channels.find(c => c.type === 'file');
        expect(fileChannel).toBeDefined();
        expect(fileChannel.path).toBeDefined();
      });
    });

    /**
     * 验证3: 监控指标收集功能
     * 确保监控系统能够正确收集和记录指标
     */
    describe('Metrics Collection', () => {
      it('should initialize metrics correctly', () => {
        expect(monitoring.metrics).toBeDefined();
        expect(monitoring.metrics.requests).toBeDefined();
        expect(monitoring.metrics.system).toBeDefined();
        expect(monitoring.metrics.alerts).toBeInstanceOf(Array);
        
        expect(monitoring.metrics.requests.total).toBe(0);
        expect(monitoring.metrics.requests.errors).toBe(0);
        expect(monitoring.metrics.requests.responseTimes).toBeInstanceOf(Array);
      });

      it('should record request metrics correctly', () => {
        const initialTotal = monitoring.metrics.requests.total;
        const initialErrors = monitoring.metrics.requests.errors;
        
        // 记录成功请求
        monitoring.recordRequest(true, 150);
        expect(monitoring.metrics.requests.total).toBe(initialTotal + 1);
        expect(monitoring.metrics.requests.errors).toBe(initialErrors);
        expect(monitoring.metrics.requests.responseTimes).toContain(150);
        
        // 记录失败请求
        monitoring.recordRequest(false, 300);
        expect(monitoring.metrics.requests.total).toBe(initialTotal + 2);
        expect(monitoring.metrics.requests.errors).toBe(initialErrors + 1);
        expect(monitoring.metrics.requests.responseTimes).toContain(300);
      });

      it('should provide monitoring status', () => {
        const status = monitoring.getStatus();
        
        expect(status).toHaveProperty('monitoring');
        expect(status).toHaveProperty('metrics');
        expect(status).toHaveProperty('config');
        
        expect(status.monitoring.enabled).toBe(true);
        expect(status.monitoring.uptime).toBeGreaterThanOrEqual(0);
        
        expect(status.metrics.requests).toBeDefined();
        expect(status.metrics.alerts).toBeDefined();
        expect(status.metrics.alerts.total).toBeGreaterThanOrEqual(0);
      });
    });

    /**
     * 验证4: 告警功能
     * 确保告警系统能够正确检测和发送告警
     */
    describe('Alerting System', () => {
      it('should format alert messages correctly', () => {
        const testData = {
          endpoint: '/health',
          error: 'Connection timeout'
        };
        
        const message = monitoring.formatAlertMessage('health_check_failed', testData);
        expect(message).toContain('/health');
        expect(message).toContain('Connection timeout');
      });

      it('should determine alert severity correctly', () => {
        expect(monitoring.getAlertSeverity('health_check_failed')).toBe('critical');
        expect(monitoring.getAlertSeverity('high_memory_usage')).toBe('warning');
        expect(monitoring.getAlertSeverity('high_error_rate')).toBe('critical');
        expect(monitoring.getAlertSeverity('unknown_type')).toBe('info');
      });

      it('should create alert objects with correct structure', async () => {
        const testData = { test: 'data' };
        
        // 监听控制台输出来验证告警
        const originalLog = console.log;
        let loggedMessage = '';
        console.log = (message) => {
          loggedMessage = message;
          originalLog(message);
        };
        
        try {
          await monitoring.sendAlert('high_memory_usage', testData);
          
          // 验证告警被记录
          expect(monitoring.metrics.alerts.length).toBeGreaterThan(0);
          
          const lastAlert = monitoring.metrics.alerts[monitoring.metrics.alerts.length - 1];
          expect(lastAlert).toHaveProperty('id');
          expect(lastAlert).toHaveProperty('type', 'high_memory_usage');
          expect(lastAlert).toHaveProperty('timestamp');
          expect(lastAlert).toHaveProperty('severity', 'warning');
          expect(lastAlert).toHaveProperty('data', testData);
          expect(lastAlert).toHaveProperty('message');
          
          // 验证控制台输出
          expect(loggedMessage).toContain('⚠️');
          expect(loggedMessage).toContain('WARNING');
        } finally {
          console.log = originalLog;
        }
      });
    });

    /**
     * 验证5: 日志记录功能
     * 确保监控系统能够正确记录日志
     */
    describe('Logging Functionality', () => {
      const testLogDir = path.join(__dirname, '../logs');
      
      beforeAll(() => {
        // 确保日志目录存在
        if (!fs.existsSync(testLogDir)) {
          fs.mkdirSync(testLogDir, { recursive: true });
        }
      });

      it('should write monitoring logs correctly', () => {
        const testData = {
          timestamp: new Date().toISOString(),
          test: 'data',
          value: 123
        };
        
        monitoring.writeMonitoringLog('test', testData);
        
        const logFile = path.join(testLogDir, 'monitoring-test.log');
        expect(fs.existsSync(logFile)).toBe(true);
        
        const logContent = fs.readFileSync(logFile, 'utf8');
        expect(logContent).toContain(JSON.stringify(testData));
      });

      it('should record health check results', () => {
        const originalWriteLog = monitoring.writeMonitoringLog;
        let loggedData = null;
        
        monitoring.writeMonitoringLog = (type, data) => {
          if (type === 'health_check') {
            loggedData = data;
          }
          originalWriteLog.call(monitoring, type, data);
        };
        
        try {
          monitoring.recordHealthCheck('/health', true, 200, 150);
          
          expect(loggedData).toBeDefined();
          expect(loggedData.endpoint).toBe('/health');
          expect(loggedData.success).toBe(true);
          expect(loggedData.statusCode).toBe(200);
          expect(loggedData.responseTime).toBe(150);
          expect(loggedData.timestamp).toBeDefined();
        } finally {
          monitoring.writeMonitoringLog = originalWriteLog;
        }
      });
    });

    /**
     * 验证6: 性能阈值检查
     * 确保监控系统能够正确检查性能阈值并触发告警
     */
    describe('Performance Threshold Checking', () => {
      it('should trigger memory usage alert when threshold exceeded', async () => {
        const initialAlertCount = monitoring.metrics.alerts.length;
        
        const highMemoryMetrics = {
          memory: {
            usage_percent: 90 // 超过默认阈值85%
          },
          requests: {
            total: 100,
            errors: 5,
            error_rate: 5
          }
        };
        
        monitoring.checkPerformanceThresholds(highMemoryMetrics);
        
        // 等待异步告警处理
        await new Promise(resolve => setTimeout(resolve, 100));
        
        expect(monitoring.metrics.alerts.length).toBeGreaterThan(initialAlertCount);
        
        const memoryAlert = monitoring.metrics.alerts.find(alert => 
          alert.type === 'high_memory_usage'
        );
        expect(memoryAlert).toBeDefined();
        expect(memoryAlert.data.current).toBe(90);
      });

      it('should trigger error rate alert when threshold exceeded', async () => {
        const initialAlertCount = monitoring.metrics.alerts.length;
        
        const highErrorMetrics = {
          memory: {
            usage_percent: 50 // 正常内存使用
          },
          requests: {
            total: 100,
            errors: 15,
            error_rate: 15 // 超过默认阈值10%
          }
        };
        
        monitoring.checkPerformanceThresholds(highErrorMetrics);
        
        // 等待异步告警处理
        await new Promise(resolve => setTimeout(resolve, 100));
        
        expect(monitoring.metrics.alerts.length).toBeGreaterThan(initialAlertCount);
        
        const errorAlert = monitoring.metrics.alerts.find(alert => 
          alert.type === 'high_error_rate'
        );
        expect(errorAlert).toBeDefined();
        expect(errorAlert.data.current).toBe(15);
      });

      it('should not trigger alerts when metrics are within thresholds', async () => {
        const initialAlertCount = monitoring.metrics.alerts.length;
        
        const normalMetrics = {
          memory: {
            usage_percent: 60 // 正常内存使用
          },
          requests: {
            total: 100,
            errors: 3,
            error_rate: 3 // 正常错误率
          }
        };
        
        monitoring.checkPerformanceThresholds(normalMetrics);
        
        // 等待可能的异步处理
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // 不应该有新的告警
        expect(monitoring.metrics.alerts.length).toBe(initialAlertCount);
      });
    });

    /**
     * 验证7: 监控系统集成
     * 确保监控系统与代理服务器正确集成
     */
    describe('Monitoring Integration', () => {
      it('should be able to check proxy server health', async () => {
        // 这个测试验证监控系统能够检查代理服务器的健康状态
        const healthCheckPromise = monitoring.checkEndpointHealth('/health', 5000, 2);
        
        // 不应该抛出异常
        await expect(healthCheckPromise).resolves.not.toThrow();
      });

      it('should handle monitoring system lifecycle correctly', () => {
        // 测试监控系统的启动和停止
        expect(() => {
          const testMonitoring = new MonitoringSetup();
          // 不实际启动，只测试初始化
          expect(testMonitoring.intervals).toEqual([]);
          expect(testMonitoring.metrics).toBeDefined();
        }).not.toThrow();
      });
    });
  });
});

// 自定义Jest匹配器
expect.extend({
  toBeWithinRange(received, floor, ceiling) {
    const pass = received >= floor && received <= ceiling;
    if (pass) {
      return {
        message: () => `expected ${received} not to be within range ${floor} - ${ceiling}`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be within range ${floor} - ${ceiling}`,
        pass: false,
      };
    }
  },
});