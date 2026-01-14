const request = require('supertest');
const app = require('../server');

describe('Health Check Endpoints', () => {
  describe('GET /health', () => {
    it('should return comprehensive health information', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
      expect(response.body).toHaveProperty('version');
      expect(response.body).toHaveProperty('environment');
      expect(response.body).toHaveProperty('memoryUsage');
      expect(response.body).toHaveProperty('bilibiliApiStatus');
      expect(response.body).toHaveProperty('configuration');

      // 验证内存使用信息
      expect(response.body.memoryUsage).toHaveProperty('used');
      expect(response.body.memoryUsage).toHaveProperty('total');
      expect(response.body.memoryUsage).toHaveProperty('rss');
      expect(response.body.memoryUsage).toHaveProperty('external');
      expect(response.body.memoryUsage).toHaveProperty('usagePercentage');

      // 验证运行时间信息
      expect(response.body.uptime).toHaveProperty('seconds');
      expect(response.body.uptime).toHaveProperty('formatted');
      expect(response.body.uptime).toHaveProperty('startTime');

      // 验证B站API状态
      expect(response.body.bilibiliApiStatus).toHaveProperty('status');
      expect(['reachable', 'unreachable']).toContain(response.body.bilibiliApiStatus.status);

      // 验证配置信息
      expect(response.body.configuration).toHaveProperty('port');
      expect(response.body.configuration).toHaveProperty('corsOrigins');
      expect(response.body.configuration).toHaveProperty('requestTimeout');
      expect(response.body.configuration).toHaveProperty('rateLimitEnabled');
    });

    it('should return valid status values', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(['healthy', 'degraded', 'unhealthy']).toContain(response.body.status);
    });

    it('should return valid timestamp format', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      const timestamp = new Date(response.body.timestamp);
      expect(timestamp).toBeInstanceOf(Date);
      expect(timestamp.getTime()).not.toBeNaN();
    });
  });

  describe('GET /health/simple', () => {
    it('should return simple health status', async () => {
      const response = await request(app)
        .get('/health/simple')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(['healthy', 'unhealthy']).toContain(response.body.status);
    });
  });

  describe('GET /health/ready', () => {
    it('should return readiness status', async () => {
      const response = await request(app)
        .get('/health/ready');

      expect([200, 503]).toContain(response.status);
      expect(response.body).toHaveProperty('status');
      
      if (response.status === 200) {
        expect(response.body.status).toBe('ready');
      } else {
        expect(response.body.status).toBe('not_ready');
        expect(response.body).toHaveProperty('reason');
      }
    });
  });

  describe('GET /health/live', () => {
    it('should return liveness status', async () => {
      const response = await request(app)
        .get('/health/live')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'alive');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('pid');
      
      expect(typeof response.body.pid).toBe('number');
      expect(response.body.pid).toBeGreaterThan(0);
    });
  });

  describe('Health Check Caching', () => {
    it('should cache Bilibili API status checks', async () => {
      // 发送两个连续的健康检查请求
      const response1 = await request(app).get('/health');
      const response2 = await request(app).get('/health');

      expect(response1.status).toBe(200);
      expect(response2.status).toBe(200);

      // 两个响应应该有相同的API状态（因为缓存）
      expect(response1.body.bilibiliApiStatus.status)
        .toBe(response2.body.bilibiliApiStatus.status);
    });
  });

  describe('Memory Usage Validation', () => {
    it('should return valid memory usage values', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      const { memoryUsage } = response.body;
      
      expect(typeof memoryUsage.used).toBe('number');
      expect(typeof memoryUsage.total).toBe('number');
      expect(typeof memoryUsage.rss).toBe('number');
      expect(typeof memoryUsage.external).toBe('number');
      expect(typeof memoryUsage.usagePercentage).toBe('number');

      expect(memoryUsage.used).toBeGreaterThan(0);
      expect(memoryUsage.total).toBeGreaterThan(0);
      expect(memoryUsage.rss).toBeGreaterThan(0);
      expect(memoryUsage.external).toBeGreaterThanOrEqual(0);
      expect(memoryUsage.usagePercentage).toBeGreaterThanOrEqual(0);
      expect(memoryUsage.usagePercentage).toBeLessThanOrEqual(100);
    });
  });
});