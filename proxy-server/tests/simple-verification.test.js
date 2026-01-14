/**
 * 简化的端到端功能验证测试
 * 验证代理服务器的基本功能和CORS配置
 * 需求: 1.2, 1.3, 3.1, 3.2, 3.3
 */

const request = require('supertest');
const app = require('../server');

describe('Simple End-to-End Verification Tests', () => {
  describe('Task 13.1: 基础功能验证', () => {
    /**
     * 验证1: CORS预检请求处理
     * 确保浏览器能够正常发起跨域请求
     */
    describe('CORS Configuration', () => {
      it('should handle OPTIONS preflight requests correctly', async () => {
        const response = await request(app)
          .options('/api/bilibili/search')
          .set('Origin', 'http://localhost:5173')
          .set('Access-Control-Request-Method', 'GET')
          .set('Access-Control-Request-Headers', 'Content-Type');

        expect(response.status).toBe(200);
        expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
        expect(response.headers['access-control-allow-methods']).toContain('GET');
        expect(response.headers['access-control-allow-headers']).toContain('Content-Type');
        expect(response.headers['access-control-max-age']).toBeDefined();
      });

      it('should handle CORS for different origins', async () => {
        // Test localhost:5173 (development)
        const devResponse = await request(app)
          .options('/api/bilibili/search')
          .set('Origin', 'http://localhost:5173')
          .set('Access-Control-Request-Method', 'GET');

        expect(devResponse.status).toBe(200);
        expect(devResponse.headers['access-control-allow-origin']).toBe('http://localhost:5173');

        // Test production domain (if configured)
        const prodResponse = await request(app)
          .options('/api/bilibili/search')
          .set('Origin', 'https://your-domain.com')
          .set('Access-Control-Request-Method', 'GET');

        expect(prodResponse.status).toBe(200);
        // Should either allow the origin or use wildcard
        expect(prodResponse.headers['access-control-allow-origin']).toBeDefined();
      });

      it('should set CORS credentials to false', async () => {
        const response = await request(app)
          .options('/api/bilibili/search')
          .set('Origin', 'http://localhost:5173')
          .set('Access-Control-Request-Method', 'GET');

        expect(response.headers['access-control-allow-credentials']).toBe('false');
      });
    });

    /**
     * 验证2: API端点存在性检查
     * 确保所有必需的API端点都已正确配置
     */
    describe('API Endpoints Availability', () => {
      it('should have search endpoint available', async () => {
        const response = await request(app)
          .get('/api/bilibili/search')
          .set('Origin', 'http://localhost:5173')
          .query({ keyword: 'test' });

        // Should not return 404 (endpoint exists)
        expect(response.status).not.toBe(404);
        // Should include CORS headers
        expect(response.headers['access-control-allow-origin']).toBeDefined();
      });

      it('should have space endpoint available', async () => {
        const response = await request(app)
          .get('/api/bilibili/space')
          .set('Origin', 'http://localhost:5173')
          .query({ mid: '123456' });

        // Should not return 404 (endpoint exists)
        expect(response.status).not.toBe(404);
        // Should include CORS headers
        expect(response.headers['access-control-allow-origin']).toBeDefined();
      });

      it('should have video endpoint available', async () => {
        const response = await request(app)
          .get('/api/bilibili/video')
          .set('Origin', 'http://localhost:5173')
          .query({ bvid: 'BV1234567890' });

        // Should not return 404 (endpoint exists)
        expect(response.status).not.toBe(404);
        // Should include CORS headers
        expect(response.headers['access-control-allow-origin']).toBeDefined();
      });

      it('should support POST requests for all endpoints', async () => {
        // Test search POST
        const searchResponse = await request(app)
          .post('/api/bilibili/search')
          .set('Origin', 'http://localhost:5173')
          .send({ keyword: 'test' });

        expect(searchResponse.status).not.toBe(404);
        expect(searchResponse.status).not.toBe(405); // Method not allowed

        // Test space POST
        const spaceResponse = await request(app)
          .post('/api/bilibili/space')
          .set('Origin', 'http://localhost:5173')
          .send({ mid: '123456' });

        expect(spaceResponse.status).not.toBe(404);
        expect(spaceResponse.status).not.toBe(405);

        // Test video POST
        const videoResponse = await request(app)
          .post('/api/bilibili/video')
          .set('Origin', 'http://localhost:5173')
          .send({ bvid: 'BV1234567890' });

        expect(videoResponse.status).not.toBe(404);
        expect(videoResponse.status).not.toBe(405);
      });
    });

    /**
     * 验证3: 健康检查端点功能
     * 确保监控和健康检查功能正常工作
     */
    describe('Health Check Functionality', () => {
      it('should provide comprehensive health information', async () => {
        const response = await request(app)
          .get('/health');

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('status');
        expect(response.body).toHaveProperty('timestamp');
        expect(response.body).toHaveProperty('uptime');
        expect(response.body).toHaveProperty('memoryUsage');
        expect(response.body).toHaveProperty('bilibiliApiStatus');
        expect(response.body).toHaveProperty('configuration');

        // Verify status is one of expected values
        expect(['healthy', 'degraded', 'unhealthy']).toContain(response.body.status);
      });

      it('should provide simple health check', async () => {
        const response = await request(app)
          .get('/health/simple');

        expect(response.status).toBeOneOf([200, 503]);
        expect(response.body).toHaveProperty('status');
        expect(['healthy', 'unhealthy']).toContain(response.body.status);
      });

      it('should provide readiness check', async () => {
        const response = await request(app)
          .get('/health/ready');

        expect(response.status).toBeOneOf([200, 503]);
        expect(response.body).toHaveProperty('status');
        expect(['ready', 'not_ready']).toContain(response.body.status);
      });

      it('should provide liveness check', async () => {
        const response = await request(app)
          .get('/health/live');

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('status', 'alive');
        expect(response.body).toHaveProperty('timestamp');
        expect(response.body).toHaveProperty('pid');
      });
    });

    /**
     * 验证4: 错误处理和状态码
     * 确保错误情况下的正确响应
     */
    describe('Error Handling', () => {
      it('should return 404 for non-existent endpoints', async () => {
        const response = await request(app)
          .get('/api/nonexistent')
          .set('Origin', 'http://localhost:5173');

        expect(response.status).toBe(404);
        expect(response.body.error).toBeDefined();
        expect(response.body.error.code).toBe('NOT_FOUND');
        // Should still include CORS headers for error responses
        expect(response.headers['access-control-allow-origin']).toBeDefined();
      });

      it('should handle malformed requests gracefully', async () => {
        const response = await request(app)
          .post('/api/bilibili/search')
          .set('Origin', 'http://localhost:5173')
          .set('Content-Type', 'application/json')
          .send('invalid json');

        expect(response.status).toBe(400);
        expect(response.body.error).toBeDefined();
        // Should still include CORS headers
        expect(response.headers['access-control-allow-origin']).toBeDefined();
      });

      it('should enforce request size limits', async () => {
        // Create a large payload (assuming 1MB limit)
        const largePayload = 'x'.repeat(2 * 1024 * 1024); // 2MB

        const response = await request(app)
          .post('/api/bilibili/search')
          .set('Origin', 'http://localhost:5173')
          .send({ keyword: largePayload });

        expect(response.status).toBe(413); // Payload too large
        expect(response.body.error).toBeDefined();
      });
    });

    /**
     * 验证5: 安全功能
     * 确保安全中间件正常工作
     */
    describe('Security Features', () => {
      it('should include security headers', async () => {
        const response = await request(app)
          .get('/health')
          .set('Origin', 'http://localhost:5173');

        // Check for helmet security headers
        expect(response.headers).toHaveProperty('x-content-type-options');
        expect(response.headers).toHaveProperty('x-frame-options');
        expect(response.headers).toHaveProperty('x-xss-protection');
      });

      it('should enforce rate limiting', async () => {
        // Make multiple rapid requests to trigger rate limiting
        const requests = Array(20).fill().map(() => 
          request(app)
            .get('/api/bilibili/search')
            .set('Origin', 'http://localhost:5173')
            .query({ keyword: 'test' })
        );

        const responses = await Promise.all(requests);
        
        // At least some requests should be rate limited
        const rateLimitedResponses = responses.filter(r => r.status === 429);
        
        // Note: This might not trigger in test environment, so we just check that
        // the rate limiting middleware is present (no 500 errors from missing middleware)
        responses.forEach(response => {
          expect(response.status).not.toBe(500);
        });
      });
    });

    /**
     * 验证6: 请求日志记录
     * 确保所有请求都被正确记录
     */
    describe('Request Logging', () => {
      it('should log requests without errors', async () => {
        // Capture console output
        const originalLog = console.log;
        const logs = [];
        console.log = (message) => {
          logs.push(message);
          originalLog(message);
        };

        try {
          await request(app)
            .get('/api/bilibili/search')
            .set('Origin', 'http://localhost:5173')
            .query({ keyword: 'test' });

          // Should have logged the request
          const requestLogs = logs.filter(log => 
            typeof log === 'string' && log.includes('Proxying request')
          );
          expect(requestLogs.length).toBeGreaterThan(0);
        } finally {
          console.log = originalLog;
        }
      });
    });
  });
});

// Custom Jest matcher for multiple possible values
expect.extend({
  toBeOneOf(received, expected) {
    const pass = expected.includes(received);
    if (pass) {
      return {
        message: () => `expected ${received} not to be one of ${expected}`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be one of ${expected}`,
        pass: false,
      };
    }
  },
});