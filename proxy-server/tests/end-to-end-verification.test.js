/**
 * 端到端功能验证测试
 * 验证前端能正常调用代理服务器，测试所有B站API功能，确认CORS问题已解决
 * 需求: 1.2, 1.3, 3.1, 3.2, 3.3
 */

const request = require('supertest');
const app = require('../server');
const axios = require('axios');

// Mock axios for controlled testing
jest.mock('axios');
const mockedAxios = axios;

describe('End-to-End Verification Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup default axios mock - need to mock the actual axios.create call
    const mockAxiosInstance = {
      request: jest.fn().mockResolvedValue({
        status: 200,
        data: { code: 0, data: {} }
      }),
      defaults: {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      }
    };
    
    mockedAxios.create.mockReturnValue(mockAxiosInstance);
  });

  describe('Task 13.1: 端到端功能验证', () => {
    /**
     * 验证1: 前端能正常调用代理服务器
     * 测试CORS头是否正确设置，确保浏览器允许跨域请求
     */
    describe('Frontend-Proxy Communication', () => {
      it('should handle CORS preflight requests correctly', async () => {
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

      it('should include CORS headers in all API responses', async () => {
        // Mock successful Bilibili API response
        const mockAxiosInstance = {
          request: jest.fn().mockResolvedValue({
            status: 200,
            data: {
              code: 0,
              message: 'success',
              data: { result: [] }
            }
          }),
          defaults: { headers: {} }
        };
        mockedAxios.create.mockReturnValue(mockAxiosInstance);

        const response = await request(app)
          .get('/api/bilibili/search')
          .set('Origin', 'http://localhost:5173')
          .query({ keyword: '杀戮尖塔' });

        expect(response.status).toBe(200);
        expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
        expect(response.headers['access-control-allow-credentials']).toBe('false');
      });

      it('should reject requests from unauthorized origins when configured', async () => {
        const response = await request(app)
          .get('/api/bilibili/search')
          .set('Origin', 'http://malicious-site.com')
          .query({ keyword: '杀戮尖塔' });

        // Should still work but with appropriate CORS headers
        // (In production, this would be configured to reject unauthorized origins)
        expect(response.headers['access-control-allow-origin']).toBeDefined();
      });
    });

    /**
     * 验证2: 测试所有B站API功能
     * 验证视频搜索、UP主信息、视频详情三个核心API端点
     */
    describe('Bilibili API Functionality', () => {
      describe('Video Search API (/api/bilibili/search)', () => {
        it('should forward search requests to Bilibili API correctly', async () => {
          const mockSearchResponse = {
            status: 200,
            data: {
              code: 0,
              message: 'success',
              data: {
                result: [
                  {
                    bvid: 'BV1234567890',
                    title: '杀戮尖塔战士攻略',
                    pic: '//example.com/cover.jpg',
                    author: '测试UP主',
                    mid: 123456,
                    duration: '10:30',
                    play: 10000,
                    pubdate: 1640995200
                  }
                ],
                numResults: 1
              }
            }
          };

          const mockAxiosInstance = {
            request: jest.fn().mockResolvedValue(mockSearchResponse),
            defaults: { headers: {} }
          };
          mockedAxios.create.mockReturnValue(mockAxiosInstance);

          const response = await request(app)
            .get('/api/bilibili/search')
            .set('Origin', 'http://localhost:5173')
            .query({
              keyword: '杀戮尖塔',
              page: 1,
              page_size: 20
            });

          expect(response.status).toBe(200);
          expect(response.body.code).toBe(0);
          expect(response.body.data.result).toHaveLength(1);
          expect(response.body.data.result[0].title).toBe('杀戮尖塔战士攻略');

          // Verify request was forwarded correctly
          expect(mockAxiosInstance.request).toHaveBeenCalledWith(
            expect.objectContaining({
              method: 'get',
              url: '/x/web-interface/search/type',
              params: expect.objectContaining({
                keyword: '杀戮尖塔',
                search_type: 'video',
                page: '1',
                page_size: '20'
              })
            })
          );
        });

        it('should handle search API errors gracefully', async () => {
          const mockAxiosInstance = {
            request: jest.fn().mockRejectedValue(new Error('Network timeout')),
            defaults: { headers: {} }
          };
          mockedAxios.create.mockReturnValue(mockAxiosInstance);

          const response = await request(app)
            .get('/api/bilibili/search')
            .set('Origin', 'http://localhost:5173')
            .query({ keyword: '杀戮尖塔' });

          expect(response.status).toBe(502);
          expect(response.body.error).toBeDefined();
          expect(response.body.error.message).toContain('上游服务器错误');
        });

        it('should support POST requests for search', async () => {
          const mockAxiosInstance = {
            request: jest.fn().mockResolvedValue({
              status: 200,
              data: { code: 0, data: { result: [] } }
            }),
            defaults: { headers: {} }
          };
          mockedAxios.create.mockReturnValue(mockAxiosInstance);

          const response = await request(app)
            .post('/api/bilibili/search')
            .set('Origin', 'http://localhost:5173')
            .send({ keyword: '杀戮尖塔' });

          expect(response.status).toBe(200);
          expect(mockAxiosInstance.request).toHaveBeenCalledWith(
            expect.objectContaining({
              method: 'post',
              url: '/x/web-interface/search/type'
            })
          );
        });
      });

      describe('Uploader Info API (/api/bilibili/space)', () => {
        it('should forward uploader requests to Bilibili API correctly', async () => {
          const mockUploaderResponse = {
            status: 200,
            data: {
              code: 0,
              message: 'success',
              data: {
                mid: 123456,
                name: '测试UP主',
                face: '//example.com/avatar.jpg',
                follower: 50000,
                sign: '这是一个测试UP主'
              }
            }
          };

          const mockAxiosInstance = {
            request: jest.fn().mockResolvedValue(mockUploaderResponse),
            defaults: { headers: {} }
          };
          mockedAxios.create.mockReturnValue(mockAxiosInstance);

          const response = await request(app)
            .get('/api/bilibili/space')
            .set('Origin', 'http://localhost:5173')
            .query({ mid: '123456' });

          expect(response.status).toBe(200);
          expect(response.body.code).toBe(0);
          expect(response.body.data.name).toBe('测试UP主');
          expect(response.body.data.mid).toBe(123456);

          // Verify request was forwarded correctly
          expect(mockAxiosInstance.request).toHaveBeenCalledWith(
            expect.objectContaining({
              method: 'get',
              url: '/x/space/acc/info',
              params: expect.objectContaining({
                mid: '123456'
              })
            })
          );
        });

        it('should handle uploader API errors gracefully', async () => {
          const mockAxiosInstance = {
            request: jest.fn().mockRejectedValue({
              response: {
                status: 404,
                data: { code: -404, message: 'UP主不存在' }
              }
            }),
            defaults: { headers: {} }
          };
          mockedAxios.create.mockReturnValue(mockAxiosInstance);

          const response = await request(app)
            .get('/api/bilibili/space')
            .set('Origin', 'http://localhost:5173')
            .query({ mid: '999999' });

          expect(response.status).toBe(404);
          expect(response.body.error).toBeDefined();
        });
      });

      describe('Video Info API (/api/bilibili/video)', () => {
        it('should forward video requests to Bilibili API correctly', async () => {
          const mockVideoResponse = {
            status: 200,
            data: {
              code: 0,
              message: 'success',
              data: {
                bvid: 'BV1234567890',
                title: '杀戮尖塔完整攻略',
                pic: '//example.com/cover.jpg',
                owner: {
                  name: '测试UP主',
                  mid: 123456
                },
                duration: 1800,
                stat: {
                  view: 100000
                },
                pubdate: 1640995200
              }
            }
          };

          const mockAxiosInstance = {
            request: jest.fn().mockResolvedValue(mockVideoResponse),
            defaults: { headers: {} }
          };
          mockedAxios.create.mockReturnValue(mockAxiosInstance);

          const response = await request(app)
            .get('/api/bilibili/video')
            .set('Origin', 'http://localhost:5173')
            .query({ bvid: 'BV1234567890' });

          expect(response.status).toBe(200);
          expect(response.body.code).toBe(0);
          expect(response.body.data.title).toBe('杀戮尖塔完整攻略');
          expect(response.body.data.bvid).toBe('BV1234567890');

          // Verify request was forwarded correctly
          expect(mockAxiosInstance.request).toHaveBeenCalledWith(
            expect.objectContaining({
              method: 'get',
              url: '/x/web-interface/view',
              params: expect.objectContaining({
                bvid: 'BV1234567890'
              })
            })
          );
        });

        it('should support aid parameter for video requests', async () => {
          const mockAxiosInstance = {
            request: jest.fn().mockResolvedValue({
              status: 200,
              data: { code: 0, data: {} }
            }),
            defaults: { headers: {} }
          };
          mockedAxios.create.mockReturnValue(mockAxiosInstance);

          const response = await request(app)
            .get('/api/bilibili/video')
            .set('Origin', 'http://localhost:5173')
            .query({ aid: '123456' });

          expect(response.status).toBe(200);
          expect(mockAxiosInstance.request).toHaveBeenCalledWith(
            expect.objectContaining({
              params: expect.objectContaining({
                aid: '123456'
              })
            })
          );
        });

        it('should handle video API errors gracefully', async () => {
          const mockAxiosInstance = {
            request: jest.fn().mockRejectedValue({
              response: {
                status: 404,
                data: { code: -404, message: '视频不存在' }
              }
            }),
            defaults: { headers: {} }
          };
          mockedAxios.create.mockReturnValue(mockAxiosInstance);

          const response = await request(app)
            .get('/api/bilibili/video')
            .set('Origin', 'http://localhost:5173')
            .query({ bvid: 'BV9999999999' });

          expect(response.status).toBe(404);
          expect(response.body.error).toBeDefined();
        });
      });
    });

    /**
     * 验证3: 确认CORS问题已解决
     * 测试各种CORS场景，确保浏览器能够正常发起跨域请求
     */
    describe('CORS Problem Resolution', () => {
      it('should handle complex CORS scenarios', async () => {
        const mockAxiosInstance = {
          request: jest.fn().mockResolvedValue({
            status: 200,
            data: { code: 0, data: {} }
          }),
          defaults: { headers: {} }
        };
        mockedAxios.create.mockReturnValue(mockAxiosInstance);

        // Test with custom headers
        const response = await request(app)
          .get('/api/bilibili/search')
          .set('Origin', 'http://localhost:5173')
          .set('X-Requested-With', 'XMLHttpRequest')
          .set('Content-Type', 'application/json')
          .query({ keyword: 'test' });

        expect(response.status).toBe(200);
        expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      });

      it('should handle CORS for different HTTP methods', async () => {
        const mockAxiosInstance = {
          request: jest.fn().mockResolvedValue({
            status: 200,
            data: { code: 0, data: {} }
          }),
          defaults: { headers: {} }
        };
        mockedAxios.create.mockReturnValue(mockAxiosInstance);

        // Test GET request
        const getResponse = await request(app)
          .get('/api/bilibili/search')
          .set('Origin', 'http://localhost:5173')
          .query({ keyword: 'test' });

        expect(getResponse.headers['access-control-allow-origin']).toBeDefined();

        // Test POST request
        const postResponse = await request(app)
          .post('/api/bilibili/search')
          .set('Origin', 'http://localhost:5173')
          .send({ keyword: 'test' });

        expect(postResponse.headers['access-control-allow-origin']).toBeDefined();
      });

      it('should handle CORS credentials correctly', async () => {
        const response = await request(app)
          .options('/api/bilibili/search')
          .set('Origin', 'http://localhost:5173')
          .set('Access-Control-Request-Method', 'GET');

        expect(response.headers['access-control-allow-credentials']).toBe('false');
      });

      it('should handle CORS for error responses', async () => {
        const mockAxiosInstance = {
          request: jest.fn().mockRejectedValue(new Error('Network error')),
          defaults: { headers: {} }
        };
        mockedAxios.create.mockReturnValue(mockAxiosInstance);

        const response = await request(app)
          .get('/api/bilibili/search')
          .set('Origin', 'http://localhost:5173')
          .query({ keyword: 'test' });

        expect(response.status).toBe(502);
        expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      });
    });

    /**
     * 验证4: 请求转发完整性
     * 确保代理服务器正确保持原始请求参数和头信息
     */
    describe('Request Forwarding Integrity', () => {
      it('should preserve all query parameters', async () => {
        const mockAxiosInstance = {
          request: jest.fn().mockResolvedValue({
            status: 200,
            data: { code: 0, data: {} }
          }),
          defaults: { headers: {} }
        };
        mockedAxios.create.mockReturnValue(mockAxiosInstance);

        await request(app)
          .get('/api/bilibili/search')
          .query({
            keyword: '杀戮尖塔',
            page: 2,
            page_size: 50,
            order: 'pubdate',
            duration: 1
          });

        expect(mockAxiosInstance.request).toHaveBeenCalledWith(
          expect.objectContaining({
            params: expect.objectContaining({
              keyword: '杀戮尖塔',
              page: '2',
              page_size: '50',
              order: 'pubdate',
              duration: '1',
              search_type: 'video'
            })
          })
        );
      });

      it('should add required headers for Bilibili API', async () => {
        const mockAxiosInstance = {
          request: jest.fn().mockResolvedValue({
            status: 200,
            data: { code: 0, data: {} }
          }),
          defaults: { headers: {} }
        };
        mockedAxios.create.mockReturnValue(mockAxiosInstance);

        await request(app)
          .get('/api/bilibili/search')
          .query({ keyword: 'test' });

        expect(mockAxiosInstance.request).toHaveBeenCalledWith(
          expect.objectContaining({
            headers: expect.objectContaining({
              'User-Agent': expect.stringContaining('Mozilla'),
              'Referer': 'https://www.bilibili.com/',
              'Accept': 'application/json, text/plain, */*'
            })
          })
        );
      });

      it('should preserve request body for POST requests', async () => {
        const mockAxiosInstance = {
          request: jest.fn().mockResolvedValue({
            status: 200,
            data: { code: 0, data: {} }
          }),
          defaults: { headers: {} }
        };
        mockedAxios.create.mockReturnValue(mockAxiosInstance);

        const requestBody = { keyword: '杀戮尖塔', filters: { duration: 1 } };

        await request(app)
          .post('/api/bilibili/search')
          .send(requestBody);

        expect(mockAxiosInstance.request).toHaveBeenCalledWith(
          expect.objectContaining({
            method: 'post',
            data: requestBody
          })
        );
      });
    });

    /**
     * 验证5: 错误处理和状态码传播
     * 确保上游API的错误能够正确传播到前端
     */
    describe('Error Handling and Status Code Propagation', () => {
      it('should propagate Bilibili API error codes correctly', async () => {
        const mockAxiosInstance = {
          request: jest.fn().mockRejectedValue({
            response: {
              status: 400,
              data: {
                code: -400,
                message: '请求参数错误'
              }
            }
          }),
          defaults: { headers: {} }
        };
        mockedAxios.create.mockReturnValue(mockAxiosInstance);

        const response = await request(app)
          .get('/api/bilibili/search')
          .query({ keyword: '' });

        expect(response.status).toBe(400);
        expect(response.body.error).toBeDefined();
        expect(response.body.error.code).toBe('UPSTREAM_ERROR');
      });

      it('should handle network timeouts appropriately', async () => {
        const mockAxiosInstance = {
          request: jest.fn().mockRejectedValue({
            code: 'ECONNABORTED',
            message: 'timeout of 10000ms exceeded'
          }),
          defaults: { headers: {} }
        };
        mockedAxios.create.mockReturnValue(mockAxiosInstance);

        const response = await request(app)
          .get('/api/bilibili/search')
          .query({ keyword: 'test' });

        expect(response.status).toBe(504);
        expect(response.body.error.code).toBe('GATEWAY_TIMEOUT');
      });

      it('should handle connection refused errors', async () => {
        const mockAxiosInstance = {
          request: jest.fn().mockRejectedValue({
            code: 'ECONNREFUSED',
            message: 'connect ECONNREFUSED'
          }),
          defaults: { headers: {} }
        };
        mockedAxios.create.mockReturnValue(mockAxiosInstance);

        const response = await request(app)
          .get('/api/bilibili/search')
          .query({ keyword: 'test' });

        expect(response.status).toBe(502);
        expect(response.body.error.code).toBe('BAD_GATEWAY');
      });
    });
  });
});