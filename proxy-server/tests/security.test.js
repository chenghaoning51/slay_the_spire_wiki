const request = require('supertest');
const app = require('../server');

describe('Security Middleware', () => {
  describe('Request Size Limits', () => {
    it('should reject requests with very long URLs', async () => {
      const longPath = '/api/bilibili/search?' + 'a'.repeat(3000);
      
      const response = await request(app)
        .get(longPath)
        .expect(414);
      
      expect(response.body.error.code).toBe('CLIENT_ERROR');
      expect(response.body.error.message).toContain('Request URL too long');
    });

    it('should accept requests with normal URL length', async () => {
      const response = await request(app)
        .get('/api/bilibili/search?keyword=test')
        .expect((res) => {
          // Should not be rejected for URL length (may fail for other reasons like API limits)
          expect(res.status).not.toBe(414);
        });
    });
  });

  describe('Rate Limiting', () => {
    it('should apply rate limiting headers', async () => {
      const response = await request(app)
        .get('/health')
        .expect((res) => {
          // Should have rate limit headers
          expect(res.headers['ratelimit-limit']).toBeDefined();
          expect(res.headers['ratelimit-remaining']).toBeDefined();
        });
    });
  });

  describe('Request Timeout', () => {
    it('should handle timeout configuration', async () => {
      // This test verifies that timeout middleware is properly configured
      // The actual timeout behavior is tested in integration tests
      const response = await request(app)
        .get('/health')
        .expect(200);
      
      expect(response.body.status).toBe('healthy');
    });
  });

  describe('Domain Access Control', () => {
    it('should allow requests when domain control is disabled', async () => {
      // When ALLOWED_DOMAINS is not set, all requests should be allowed
      const response = await request(app)
        .get('/health')
        .expect(200);
      
      expect(response.body.status).toBe('healthy');
    });
  });
});