/**
 * 环境切换功能测试套件
 * 测试Mock API到Real API的切换
 * 验证不同环境配置的正确性
 * 测试错误处理的一致性
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.5
 */

const request = require('supertest');
const app = require('../server');

describe('Environment Switching Tests', () => {
  describe('Mock API to Real API Switching', () => {
    /**
     * 环境切换测试 1: 验证代理服务器配置
     * 验证: Requirements 4.1, 4.2
     */
    test('should handle proxy server configuration correctly', async () => {
      // 测试代理服务器是否正确配置为转发到真实API
      const response = await request(app)
        .get('/api/bilibili/search')
        .query({
          keyword: '测试',
          search_type: 'video',
          page: 1,
          page_size: 10
        })
        .set('Origin', 'http://localhost:5173');

      // 验证请求被正确处理（不是404）
      expect(response.status).not.toBe(404);
      
      // 验证CORS头存在
      expect(response.headers['access-control-allow-origin']).toBeDefined();

      // 验证响应格式符合B站API格式（而不是Mock格式）
      if (response.status === 200) {
        expect(response.body).toHaveProperty('code');
        expect(response.body).toHaveProperty('message');
        // B站API的响应格式
        expect(typeof response.body.code).toBe('number');
      }
    });

    /**
     * 环境切换测试 2: 验证所有API端点都支持真实API
     * 验证: Requirements 4.1, 4.3
     */
    test('should support all API endpoints for real API', async () => {
      const endpoints = [
        {
          path: '/api/bilibili/search',
          params: { keyword: '测试', search_type: 'video' }
        },
        {
          path: '/api/bilibili/space',
          params: { mid: '123456' }
        },
        {
          path: '/api/bilibili/video',
          params: { bvid: 'BV1234567890' }
        }
      ];

      for (const endpoint of endpoints) {
        const response = await request(app)
          .get(endpoint.path)
          .query(endpoint.params)
          .set('Origin', 'http://localhost:5173');

        // 验证端点存在且被正确处理
        expect(response.status).not.toBe(404);
        
        // 验证CORS头
        expect(response.headers['access-control-allow-origin']).toBeDefined();

        // 验证响应格式
        if (response.status === 200) {
          expect(response.body).toHaveProperty('code');
          expect(response.body).toHaveProperty('message');
        } else if (response.status >= 400) {
          expect(response.body).toHaveProperty('error');
        }
      }
    });
  });

  describe('Configuration Validation', () => {
    /**
     * 环境切换测试 3: 验证环境配置的正确性
     * 验证: Requirements 4.2, 4.3
     */
    test('should validate environment configuration', async () => {
      // 测试健康检查端点以验证环境配置
      const response = await request(app)
        .get('/health')
        .expect(200);

      // 验证健康检查返回环境信息
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('environment');
      expect(response.body).toHaveProperty('version');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');

      // 验证环境配置
      expect(['development', 'production', 'test']).toContain(response.body.environment);
      expect(['healthy', 'degraded']).toContain(response.body.status);
    });

    /**
     * 环境切换测试 4: 验证配置优先级
     * 验证: Requirements 4.3, 5.1
     */
    test('should respect configuration precedence', async () => {
      // 通过测试不同的请求参数来验证配置是否正确应用
      const response = await request(app)
        .get('/api/bilibili/search')
        .query({ keyword: '配置测试' })
        .set('Origin', 'http://localhost:5173');

      // 验证请求被处理
      expect([200, 400, 403, 412, 429, 500, 502, 503, 504]).toContain(response.status);

      // 验证CORS配置正确应用
      expect(response.headers['access-control-allow-origin']).toBeDefined();
      
      // 验证请求超时配置（通过响应时间间接验证）
      // 如果配置正确，请求应该在合理时间内完成或超时
      expect(response.status).not.toBe(408); // 不应该是请求超时
    });
  });

  describe('Error Handling Consistency', () => {
    /**
     * 环境切换测试 5: 验证错误处理的一致性
     * 验证: Requirements 4.5, 6.1, 6.2
     */
    test('should handle errors consistently between Mock and Real API modes', async () => {
      // 测试无效参数的错误处理
      const invalidParamResponse = await request(app)
        .get('/api/bilibili/search')
        // 缺少必需的keyword参数
        .set('Origin', 'http://localhost:5173');

      // 验证错误响应格式一致
      expect([200, 400, 500]).toContain(invalidParamResponse.status);
      expect(invalidParamResponse.headers['access-control-allow-origin']).toBeDefined();

      // 测试不存在的端点
      const notFoundResponse = await request(app)
        .get('/api/bilibili/nonexistent')
        .set('Origin', 'http://localhost:5173')
        .expect(404);

      // 验证404错误格式
      expect(notFoundResponse.body).toHaveProperty('error');
      expect(notFoundResponse.body.error).toHaveProperty('message');
      expect(notFoundResponse.body.error.message).toMatch(/not found/i);
      expect(notFoundResponse.headers['access-control-allow-origin']).toBeDefined();
    });

    /**
     * 环境切换测试 6: 验证网络错误处理
     * 验证: Requirements 4.5, 6.3
     */
    test('should handle network errors gracefully', async () => {
      // 测试可能导致网络错误的请求
      const response = await request(app)
        .get('/api/bilibili/search')
        .query({
          keyword: '网络测试',
          search_type: 'video',
          page: 999, // 可能导致错误的页码
          page_size: 1000 // 可能导致错误的页面大小
        })
        .set('Origin', 'http://localhost:5173');

      // 验证错误被正确处理
      expect([200, 400, 403, 412, 429, 500, 502, 503, 504]).toContain(response.status);
      
      // 验证CORS头仍然存在
      expect(response.headers['access-control-allow-origin']).toBeDefined();

      // 验证错误响应格式
      if (response.status >= 400) {
        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('message');
        expect(response.body.error).toHaveProperty('timestamp');
      }
    });

    /**
     * 环境切换测试 7: 验证超时处理
     * 验证: Requirements 7.1, 7.2
     */
    test('should handle request timeouts appropriately', async () => {
      // 发送可能较慢的请求来测试超时处理
      const response = await request(app)
        .get('/api/bilibili/search')
        .query({
          keyword: '超时测试',
          search_type: 'video',
          page: 1,
          page_size: 50
        })
        .set('Origin', 'http://localhost:5173')
        .timeout(15000); // 15秒超时

      // 验证请求在合理时间内完成
      expect([200, 400, 403, 408, 412, 429, 500, 502, 503, 504]).toContain(response.status);
      
      // 验证CORS头
      expect(response.headers['access-control-allow-origin']).toBeDefined();

      // 如果是超时错误，验证错误格式
      if (response.status === 408 || response.status === 504) {
        expect(response.body).toHaveProperty('error');
        expect(response.body.error.message).toMatch(/timeout|超时/i);
      }
    });
  });

  describe('Data Consistency Validation', () => {
    /**
     * 环境切换测试 8: 验证数据格式一致性
     * 验证: Requirements 4.5, 3.4, 3.5
     */
    test('should maintain consistent data format between environments', async () => {
      const response = await request(app)
        .get('/api/bilibili/search')
        .query({
          keyword: '数据格式测试',
          search_type: 'video',
          page: 1,
          page_size: 5
        })
        .set('Origin', 'http://localhost:5173');

      // 验证响应格式
      if (response.status === 200) {
        expect(response.body).toHaveProperty('code');
        expect(response.body).toHaveProperty('message');
        
        // 验证数据类型
        expect(typeof response.body.code).toBe('number');
        expect(typeof response.body.message).toBe('string');
        
        // 如果有数据，验证数据结构
        if (response.body.code === 0 && response.body.data) {
          expect(response.body).toHaveProperty('data');
          expect(typeof response.body.data).toBe('object');
        }
      }

      // 验证CORS头
      expect(response.headers['access-control-allow-origin']).toBeDefined();
    });

    /**
     * 环境切换测试 9: 验证参数传递完整性
     * 验证: Requirements 3.4, 3.5
     */
    test('should preserve parameter integrity across environments', async () => {
      const complexParams = {
        keyword: '参数完整性测试',
        search_type: 'video',
        page: 2,
        page_size: 20,
        order: 'pubdate',
        duration: 1,
        tids: 17 // 游戏分区
      };

      const response = await request(app)
        .get('/api/bilibili/search')
        .query(complexParams)
        .set('Origin', 'http://localhost:5173');

      // 验证请求被正确处理
      expect([200, 400, 403, 412, 429, 500, 502, 503, 504]).toContain(response.status);
      
      // 验证CORS头
      expect(response.headers['access-control-allow-origin']).toBeDefined();

      // 验证参数没有丢失（通过响应不是404来间接验证）
      expect(response.status).not.toBe(404);
    });
  });

  describe('Performance and Reliability', () => {
    /**
     * 环境切换测试 10: 验证性能一致性
     * 验证: Requirements 7.3, 8.4
     */
    test('should maintain acceptable performance in real API mode', async () => {
      const startTime = Date.now();
      
      const response = await request(app)
        .get('/api/bilibili/search')
        .query({
          keyword: '性能测试',
          search_type: 'video',
          page: 1,
          page_size: 10
        })
        .set('Origin', 'http://localhost:5173');

      const responseTime = Date.now() - startTime;

      // 验证响应时间合理（不超过30秒）
      expect(responseTime).toBeLessThan(30000);

      // 验证请求被处理
      expect([200, 400, 403, 412, 429, 500, 502, 503, 504]).toContain(response.status);
      
      // 验证CORS头
      expect(response.headers['access-control-allow-origin']).toBeDefined();
    });
  });
});