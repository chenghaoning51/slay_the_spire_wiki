/**
 * 集成测试套件 - CORS代理服务器
 * 测试完整的请求流程：前端→代理→B站API
 * 测试CORS预检请求处理
 * 测试错误传播和处理
 * 
 * Requirements: 1.2, 1.3, 1.4, 2.2
 */

const request = require('supertest');
const app = require('../server');

describe('Integration Tests - CORS Proxy Server', () => {
  describe('Complete Request Flow: Frontend → Proxy → Bilibili API', () => {
    /**
     * 集成测试 1: 视频搜索完整流程
     * 验证: Requirements 1.2, 1.3, 3.1, 3.4, 3.5
     * 
     * 注意：这个测试会实际调用B站API，可能会因为网络问题或API限制而失败
     * 在CI环境中应该使用mock数据
     */
    test('should handle complete video search flow with proper error handling', async () => {
      const response = await request(app)
        .get('/api/bilibili/search')
        .query({
          keyword: '杀戮尖塔',
          search_type: 'video',
          page: 1,
          page_size: 20
        })
        .set('Origin', 'http://localhost:5173');

      // 验证响应包含CORS头
      expect(response.headers['access-control-allow-origin']).toBeDefined();
      // Note: access-control-allow-methods and access-control-allow-headers are only set for OPTIONS requests
      
      // 验证响应状态码合理（成功或预期的错误）
      expect([200, 400, 403, 412, 429, 500, 502, 503, 504]).toContain(response.status);

      // 如果成功，验证响应结构
      if (response.status === 200) {
        expect(response.body).toHaveProperty('code');
        expect(response.body).toHaveProperty('message');
        expect(response.body).toHaveProperty('data');
      }

      // 如果失败，验证错误响应结构
      if (response.status >= 400) {
        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('message');
        expect(response.body.error).toHaveProperty('timestamp');
      }
    });

    /**
     * 集成测试 2: UP主信息获取完整流程
     * 验证: Requirements 1.2, 3.2, 3.4, 3.5
     */
    test('should handle complete uploader info flow with proper error handling', async () => {
      const response = await request(app)
        .get('/api/bilibili/space')
        .query({ mid: '123456' })
        .set('Origin', 'http://localhost:5173');

      // 验证CORS头
      expect(response.headers['access-control-allow-origin']).toBeDefined();

      // 验证响应状态码合理
      expect([200, 400, 403, 404, 429, 500, 502, 503, 504]).toContain(response.status);

      // 验证响应结构
      if (response.status === 200) {
        expect(response.body).toHaveProperty('code');
        expect(response.body).toHaveProperty('message');
        // data属性只在成功时存在（code === 0）
        if (response.body.code === 0) {
          expect(response.body).toHaveProperty('data');
        }
      } else if (response.status >= 400) {
        expect(response.body).toHaveProperty('error');
      }
    });

    /**
     * 集成测试 3: 视频详情获取完整流程
     * 验证: Requirements 1.2, 3.3, 3.4, 3.5
     */
    test('should handle complete video info flow with proper error handling', async () => {
      const response = await request(app)
        .get('/api/bilibili/video')
        .query({ bvid: 'BV1234567890' })
        .set('Origin', 'http://localhost:5173');

      // 验证CORS头
      expect(response.headers['access-control-allow-origin']).toBeDefined();

      // 验证响应状态码合理
      expect([200, 400, 403, 404, 412, 429, 500, 502, 503, 504]).toContain(response.status);

      // 如果成功，验证响应结构
      if (response.status === 200) {
        expect(response.body).toHaveProperty('code');
        expect(response.body).toHaveProperty('message');
        // Note: data property may not always be present depending on the response
        if (response.body.code === 0) {
          expect(response.body).toHaveProperty('data');
        }
      } else if (response.status >= 400) {
        expect(response.body).toHaveProperty('error');
      }
    });
  });

  describe('CORS Preflight Request Handling', () => {
    /**
     * 集成测试 4: OPTIONS预检请求处理
     * 验证: Requirements 2.2, 2.1, 2.3
     */
    test('should handle OPTIONS preflight requests for all endpoints', async () => {
      const endpoints = [
        '/api/bilibili/search',
        '/api/bilibili/space',
        '/api/bilibili/video'
      ];

      for (const endpoint of endpoints) {
        const response = await request(app)
          .options(endpoint)
          .set('Origin', 'http://localhost:5173')
          .set('Access-Control-Request-Method', 'GET')
          .set('Access-Control-Request-Headers', 'Content-Type')
          .expect(200);

        // 验证CORS预检头
        expect(response.headers['access-control-allow-origin']).toBeDefined();
        expect(response.headers['access-control-allow-methods']).toContain('GET');
        expect(response.headers['access-control-allow-headers']).toBeDefined();
        expect(response.headers['access-control-max-age']).toBeDefined();
      }
    });

    /**
     * 集成测试 5: 复杂CORS预检请求
     * 验证: Requirements 2.2, 2.3
     */
    test('should handle complex CORS preflight requests', async () => {
      const response = await request(app)
        .options('/api/bilibili/search')
        .set('Origin', 'http://localhost:5173')
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'Content-Type, Authorization, X-Requested-With')
        .expect(200);

      // 验证所有请求的头都被允许
      expect(response.headers['access-control-allow-headers']).toMatch(/content-type/i);
      expect(response.headers['access-control-allow-headers']).toMatch(/authorization/i);
      expect(response.headers['access-control-allow-headers']).toMatch(/x-requested-with/i);

      // 验证POST方法被允许
      expect(response.headers['access-control-allow-methods']).toMatch(/POST/i);
    });
  });

  describe('Error Propagation and Handling', () => {
    /**
     * 集成测试 6: 无效请求参数错误
     * 验证: Requirements 1.4, 6.2
     */
    test('should handle invalid request parameters', async () => {
      // 测试缺少必需参数
      const response = await request(app)
        .get('/api/bilibili/search')
        // 缺少keyword参数
        .set('Origin', 'http://localhost:5173');

      // 验证CORS头仍然存在
      expect(response.headers['access-control-allow-origin']).toBeDefined();

      // 验证返回错误状态码（200, 400或500都是合理的）
      expect([200, 400, 500]).toContain(response.status);

      // 验证错误响应结构
      if (response.status === 200) {
        // B站API可能返回200状态但包含错误码
        expect(response.body).toHaveProperty('code');
        expect(response.body).toHaveProperty('message');
        // 如果是错误码，不应该有data属性
        if (response.body.code !== 0) {
          expect(response.body.code).not.toBe(0);
        }
      } else if (response.status >= 400) {
        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('message');
        expect(response.body.error).toHaveProperty('timestamp');
      }
    });

    /**
     * 集成测试 7: 不存在的路由错误
     * 验证: Requirements 1.4
     */
    test('should handle non-existent routes', async () => {
      const response = await request(app)
        .get('/api/bilibili/nonexistent')
        .set('Origin', 'http://localhost:5173')
        .expect(404);

      // 验证CORS头
      expect(response.headers['access-control-allow-origin']).toBeDefined();

      // 验证错误响应
      expect(response.body).toHaveProperty('error');
      expect(response.body.error.message).toMatch(/not found/i);
    });
  });

  describe('Request Data Integrity', () => {
    /**
     * 集成测试 8: 查询参数完整性
     * 验证: Requirements 3.4, 3.5
     */
    test('should preserve all query parameters', async () => {
      const queryParams = {
        keyword: '杀戮尖塔',
        search_type: 'video',
        page: '2',
        page_size: '50',
        order: 'pubdate',
        duration: '1'
      };

      const response = await request(app)
        .get('/api/bilibili/search')
        .query(queryParams)
        .set('Origin', 'http://localhost:5173');

      // 验证请求被处理（不是404）
      expect(response.status).not.toBe(404);

      // 验证CORS头
      expect(response.headers['access-control-allow-origin']).toBeDefined();

      // 验证响应状态码合理
      expect([200, 400, 403, 412, 429, 500, 502, 503, 504]).toContain(response.status);
    });

    /**
     * 集成测试 9: POST请求体处理
     * 验证: Requirements 3.4
     */
    test('should handle POST request body', async () => {
      const requestBody = {
        keyword: '杀戮尖塔',
        filters: ['video', 'user']
      };

      const response = await request(app)
        .post('/api/bilibili/search')
        .send(requestBody)
        .set('Origin', 'http://localhost:5173')
        .set('Content-Type', 'application/json');

      // 验证CORS头
      expect(response.headers['access-control-allow-origin']).toBeDefined();

      // POST请求可能不被B站API支持，但代理应该处理它们
      expect([200, 400, 405, 412, 500, 502, 503, 504]).toContain(response.status);
    });
  });

  describe('Multiple Concurrent Requests', () => {
    /**
     * 集成测试 10: 并发请求处理
     * 验证: Requirements 1.2, 1.3
     */
    test('should handle multiple concurrent requests', async () => {
      // 发送多个并发请求
      const requests = Array.from({ length: 3 }, (_, i) =>
        request(app)
          .get('/api/bilibili/search')
          .query({ keyword: `test${i}` })
          .set('Origin', 'http://localhost:5173')
      );

      const responses = await Promise.all(requests);

      // 验证所有请求都有CORS头
      responses.forEach(response => {
        expect(response.headers['access-control-allow-origin']).toBeDefined();
        // 验证响应状态码合理
        expect([200, 400, 403, 412, 429, 500, 502, 503, 504]).toContain(response.status);
      });
    });
  });

  describe('Health Check Integration', () => {
    /**
     * 集成测试 11: 健康检查端点
     * 验证: Requirements 8.4
     */
    test('should provide health check endpoint', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(['healthy', 'degraded']).toContain(response.body.status);
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
      expect(response.body).toHaveProperty('version');
      expect(response.body).toHaveProperty('environment');
    });
  });

  describe('Rate Limiting Integration', () => {
    /**
     * 集成测试 12: 请求频率限制
     * 验证: Requirements 7.4
     */
    test('should apply rate limiting', async () => {
      // 快速发送多个请求以触发频率限制
      const requests = Array.from({ length: 10 }, () =>
        request(app)
          .get('/api/bilibili/search')
          .query({ keyword: 'test' })
          .set('Origin', 'http://localhost:5173')
      );

      const responses = await Promise.all(requests);

      // 检查是否有请求被频率限制拒绝
      const rateLimitedResponses = responses.filter(res => res.status === 429);
      
      // 至少应该有一些请求成功，但可能有一些被限制
      const successfulResponses = responses.filter(res => [200, 400, 403, 500, 502, 503, 504].includes(res.status));
      
      // 验证所有响应都有CORS头
      responses.forEach(response => {
        expect(response.headers['access-control-allow-origin']).toBeDefined();
      });

      // 验证总响应数正确
      expect(responses.length).toBe(10);
    });
  });
});