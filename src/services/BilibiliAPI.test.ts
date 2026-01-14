/**
 * BilibiliAPI 单元测试
 * 需求: 2.4, 3.4
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { BilibiliAPI, APIError } from './BilibiliAPI';

// 创建MSW服务器
const server = setupServer();

describe('BilibiliAPI 单元测试', () => {
  const api = new BilibiliAPI();

  beforeAll(() => {
    // 启动MSW服务器
    server.listen({ onUnhandledRequest: 'bypass' });
  });

  afterEach(() => {
    // 重置所有处理器
    server.resetHandlers();
  });

  afterAll(() => {
    // 关闭MSW服务器
    server.close();
  });

  describe('searchVideos - 成功场景', () => {
    it('应该成功搜索视频并返回正确格式的数据', async () => {
      // 模拟B站API成功响应
      server.use(
        http.get('https://api.bilibili.com/x/web-interface/search/type', () => {
          return HttpResponse.json({
            code: 0,
            message: 'success',
            data: {
              numResults: 100,
              result: [
                {
                  bvid: 'BV1xx411c7mD',
                  title: '杀戮尖塔攻略视频',
                  pic: '//i0.hdslb.com/bfs/archive/test.jpg',
                  author: '测试UP主',
                  mid: 123456,
                  duration: 600,
                  play: 10000,
                  pubdate: 1609459200, // 2021-01-01
                },
              ],
            },
          });
        })
      );

      const result = await api.searchVideos('杀戮尖塔', 1, 20);

      expect(result).toBeDefined();
      expect(result.videos).toHaveLength(1);
      expect(result.total).toBe(100);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);

      const video = result.videos[0];
      expect(video.id).toBe('BV1xx411c7mD');
      expect(video.title).toBe('杀戮尖塔攻略视频');
      expect(video.cover).toBe('https://i0.hdslb.com/bfs/archive/test.jpg');
      expect(video.author).toBe('测试UP主');
      expect(video.authorId).toBe('123456');
      expect(video.duration).toBe(600);
      expect(video.playCount).toBe(10000);
      expect(video.url).toBe('https://www.bilibili.com/video/BV1xx411c7mD');
    });

    it('应该正确处理HTML标签', async () => {
      server.use(
        http.get('https://api.bilibili.com/x/web-interface/search/type', () => {
          return HttpResponse.json({
            code: 0,
            data: {
              numResults: 1,
              result: [
                {
                  bvid: 'BV1234567890',
                  title: '<em class="keyword">杀戮尖塔</em>攻略',
                  pic: '//test.jpg',
                  author: 'UP主',
                  mid: 123,
                  duration: 300,
                  play: 1000,
                  pubdate: 1609459200,
                },
              ],
            },
          });
        })
      );

      const result = await api.searchVideos('杀戮尖塔');
      expect(result.videos[0].title).toBe('杀戮尖塔攻略');
    });

    it('应该正确处理空结果', async () => {
      server.use(
        http.get('https://api.bilibili.com/x/web-interface/search/type', () => {
          return HttpResponse.json({
            code: 0,
            data: {
              numResults: 0,
              result: [],
            },
          });
        })
      );

      const result = await api.searchVideos('不存在的关键词');
      expect(result.videos).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('searchVideos - 失败场景', () => {
    it('应该处理B站API返回的错误', async () => {
      server.use(
        http.get('https://api.bilibili.com/x/web-interface/search/type', () => {
          return HttpResponse.json({
            code: -400,
            message: '请求错误',
          });
        })
      );

      await expect(api.searchVideos('测试')).rejects.toThrow('B站API返回错误');
    });

    it('应该处理网络错误', async () => {
      server.use(
        http.get('https://api.bilibili.com/x/web-interface/search/type', () => {
          return HttpResponse.error();
        })
      );

      await expect(api.searchVideos('测试')).rejects.toThrow(APIError);
    });
  });

  describe('getUploaderInfo - 成功场景', () => {
    it('应该成功获取UP主信息', async () => {
      server.use(
        http.get('https://api.bilibili.com/x/space/acc/info', () => {
          return HttpResponse.json({
            code: 0,
            data: {
              mid: 123456,
              name: '测试UP主',
              face: '//i0.hdslb.com/bfs/face/test.jpg',
              follower: 50000,
              sign: '这是一个测试UP主',
            },
          });
        })
      );

      const uploader = await api.getUploaderInfo('123456');

      expect(uploader).toBeDefined();
      expect(uploader.id).toBe('123456');
      expect(uploader.name).toBe('测试UP主');
      expect(uploader.avatar).toBe('https://i0.hdslb.com/bfs/face/test.jpg');
      expect(uploader.followerCount).toBe(50000);
      expect(uploader.description).toBe('这是一个测试UP主');
      expect(uploader.url).toBe('https://space.bilibili.com/123456');
    });

    it('应该处理缺失的可选字段', async () => {
      server.use(
        http.get('https://api.bilibili.com/x/space/acc/info', () => {
          return HttpResponse.json({
            code: 0,
            data: {
              mid: 123456,
              name: '测试UP主',
              face: '//test.jpg',
            },
          });
        })
      );

      const uploader = await api.getUploaderInfo('123456');
      expect(uploader.followerCount).toBe(0);
      expect(uploader.description).toBe('');
    });
  });

  describe('getUploaderInfo - 失败场景', () => {
    it('应该处理B站API返回的错误', async () => {
      server.use(
        http.get('https://api.bilibili.com/x/space/acc/info', () => {
          return HttpResponse.json({
            code: -404,
            message: 'UP主不存在',
          });
        })
      );

      await expect(api.getUploaderInfo('999999')).rejects.toThrow(APIError);
    });

    it('应该处理网络错误', async () => {
      server.use(
        http.get('https://api.bilibili.com/x/space/acc/info', () => {
          return HttpResponse.error();
        })
      );

      await expect(api.getUploaderInfo('123456')).rejects.toThrow(APIError);
    });
  });

  describe('getVideoInfo - 成功场景', () => {
    it('应该成功获取视频详情', async () => {
      server.use(
        http.get('https://api.bilibili.com/x/web-interface/view', () => {
          return HttpResponse.json({
            code: 0,
            data: {
              bvid: 'BV1xx411c7mD',
              title: '杀戮尖塔攻略',
              pic: '//i0.hdslb.com/bfs/archive/test.jpg',
              owner: {
                mid: 123456,
                name: '测试UP主',
              },
              duration: 600,
              stat: {
                view: 10000,
              },
              pubdate: 1609459200,
            },
          });
        })
      );

      const video = await api.getVideoInfo('BV1xx411c7mD');

      expect(video).toBeDefined();
      expect(video.id).toBe('BV1xx411c7mD');
      expect(video.title).toBe('杀戮尖塔攻略');
      expect(video.cover).toBe('https://i0.hdslb.com/bfs/archive/test.jpg');
      expect(video.author).toBe('测试UP主');
      expect(video.authorId).toBe('123456');
      expect(video.duration).toBe(600);
      expect(video.playCount).toBe(10000);
      expect(video.url).toBe('https://www.bilibili.com/video/BV1xx411c7mD');
    });
  });

  describe('getVideoInfo - 失败场景', () => {
    it('应该处理B站API返回的错误', async () => {
      server.use(
        http.get('https://api.bilibili.com/x/web-interface/view', () => {
          return HttpResponse.json({
            code: -404,
            message: '视频不存在',
          });
        })
      );

      await expect(api.getVideoInfo('BV9999999999')).rejects.toThrow(APIError);
    });

    it('应该处理网络错误', async () => {
      server.use(
        http.get('https://api.bilibili.com/x/web-interface/view', () => {
          return HttpResponse.error();
        })
      );

      await expect(api.getVideoInfo('BV1xx411c7mD')).rejects.toThrow(APIError);
    });
  });
});
