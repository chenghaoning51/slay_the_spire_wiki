const request = require('supertest');
const app = require('../server');

describe('Bilibili API Routes', () => {
  describe('Route Mapping', () => {
    test('should have /api/bilibili/search route', async () => {
      const response = await request(app)
        .get('/api/bilibili/search?keyword=test')
        .expect((res) => {
          // 应该不是404错误，说明路由存在
          expect(res.status).not.toBe(404);
        });
    });

    test('should have /api/bilibili/space route', async () => {
      const response = await request(app)
        .get('/api/bilibili/space?mid=123456')
        .expect((res) => {
          // 应该不是404错误，说明路由存在
          expect(res.status).not.toBe(404);
        });
    });

    test('should have /api/bilibili/video route', async () => {
      const response = await request(app)
        .get('/api/bilibili/video?bvid=BV1xx411c7mD')
        .expect((res) => {
          // 应该不是404错误，说明路由存在
          expect(res.status).not.toBe(404);
        });
    });
  });

  describe('Request Method Support', () => {
    test('should support GET requests', async () => {
      const response = await request(app)
        .get('/api/bilibili/search?keyword=test')
        .expect((res) => {
          expect(res.status).not.toBe(405); // Method Not Allowed
        });
    });

    test('should handle POST requests (even if upstream API rejects them)', async () => {
      const response = await request(app)
        .post('/api/bilibili/search')
        .send({ keyword: 'test' })
        .expect((res) => {
          // The proxy should forward the request, but Bilibili API may reject POST requests
          // This is expected behavior - we're testing that the proxy handles the request
          expect([200, 405, 412]).toContain(res.status);
        });
    });
  });

  describe('CORS Headers', () => {
    test('should include CORS headers in responses', async () => {
      const response = await request(app)
        .get('/api/bilibili/search?keyword=test')
        .set('Origin', 'http://localhost:5173')
        .expect((res) => {
          expect(res.headers['access-control-allow-origin']).toBeDefined();
        });
    });

    test('should handle OPTIONS preflight requests', async () => {
      const response = await request(app)
        .options('/api/bilibili/search')
        .expect(200)
        .expect((res) => {
          expect(res.headers['access-control-allow-methods']).toBeDefined();
          expect(res.headers['access-control-allow-headers']).toBeDefined();
        });
    });
  });
});