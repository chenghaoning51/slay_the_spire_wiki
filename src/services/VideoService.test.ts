/**
 * VideoService 属性测试
 * Feature: slay-the-spire-guide-app, Property 4: 视频点击导航
 * Feature: slay-the-spire-guide-app, Property 9: URL有效性（视频URL部分）
 * 验证: 需求 2.3, 4.3, 8.4
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { VideoService } from './VideoService';

describe('VideoService 属性测试', () => {
  const videoService = new VideoService();

  describe('Property 4: 视频点击导航', () => {
    it('对于任何视频对象，getVideoUrl应生成正确的B站视频URL', () => {
      fc.assert(
        fc.property(
          // 生成随机的BV号格式字符串（只包含字母数字）
          fc.array(
            fc.oneof(
              fc.integer({ min: 0, max: 9 }).map(n => n.toString()),
              fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', 'A', 'B', 'C', 'D', 'E', 'F', 'x', 'y', 'z')
            ),
            { minLength: 10, maxLength: 12 }
          ).map(arr => 'BV' + arr.join('')),
          (videoId) => {
            const url = videoService.getVideoUrl(videoId);

            // 验证URL格式正确
            expect(url).toBeDefined();
            expect(typeof url).toBe('string');
            expect(url).toBe(`https://www.bilibili.com/video/${videoId}`);

            // 验证URL可以被解析
            const parsedUrl = new URL(url);
            expect(parsedUrl.protocol).toBe('https:');
            expect(parsedUrl.hostname).toBe('www.bilibili.com');
            expect(parsedUrl.pathname).toBe(`/video/${videoId}`);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('对于任何有效的BV号，生成的URL应该符合B站视频URL格式', () => {
      fc.assert(
        fc.property(
          // 生成更真实的BV号格式（BV + 10位字母数字组合）
          fc.array(
            fc.oneof(
              fc.integer({ min: 0, max: 9 }).map(n => n.toString()),
              fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', 'A', 'B', 'C', 'D', 'E', 'F')
            ),
            { minLength: 10, maxLength: 10 }
          ).map(arr => 'BV' + arr.join('')),
          (bvid) => {
            const url = videoService.getVideoUrl(bvid);

            // 验证URL以正确的前缀开始
            expect(url).toMatch(/^https:\/\/www\.bilibili\.com\/video\/BV/);

            // 验证URL包含BV号
            expect(url).toContain(bvid);

            // 验证URL可以被正确解析
            expect(() => new URL(url)).not.toThrow();
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 9: URL有效性（视频URL部分）', () => {
    it('对于任何视频ID，生成的URL应该是有效的URL格式', () => {
      fc.assert(
        fc.property(
          // 生成字母数字字符串作为视频ID
          fc.array(
            fc.oneof(
              fc.integer({ min: 0, max: 9 }).map(n => n.toString()),
              fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', 'A', 'B', 'C', 'D', 'E', 'F', 'x', 'y', 'z', '_', '-')
            ),
            { minLength: 1, maxLength: 50 }
          ).map(arr => arr.join('')),
          (videoId) => {
            const url = videoService.getVideoUrl(videoId);

            // 验证URL是有效的URL格式
            expect(() => new URL(url)).not.toThrow();

            // 验证URL结构
            const parsedUrl = new URL(url);
            expect(parsedUrl.protocol).toBe('https:');
            expect(parsedUrl.hostname).toBe('www.bilibili.com');
            expect(parsedUrl.pathname).toContain('/video/');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('生成的URL应该符合B站视频URL的规范格式', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.oneof(
              fc.integer({ min: 0, max: 9 }).map(n => n.toString()),
              fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', 'A', 'B', 'C', 'D', 'E', 'F')
            ),
            { minLength: 1, maxLength: 20 }
          ).map(arr => arr.join('')),
          (videoId) => {
            const url = videoService.getVideoUrl(videoId);

            // 验证URL格式符合规范
            expect(url).toMatch(/^https:\/\/www\.bilibili\.com\/video\/.+$/);

            // 验证URL可以被解析
            const parsedUrl = new URL(url);
            expect(parsedUrl.protocol).toBe('https:');
            expect(parsedUrl.hostname).toBe('www.bilibili.com');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('对于包含安全字符的视频ID，URL应该保持有效', () => {
      fc.assert(
        fc.property(
          // 生成包含安全字符的字符串
          fc.array(
            fc.oneof(
              fc.integer({ min: 0, max: 9 }).map(n => n.toString()),
              fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', '_', '-', '.')
            ),
            { minLength: 1, maxLength: 30 }
          ).map(arr => arr.join('') + 'test'),
          (videoId) => {
            const url = videoService.getVideoUrl(videoId);

            // 验证URL仍然有效
            expect(() => new URL(url)).not.toThrow();

            // 验证基本结构正确
            const parsedUrl = new URL(url);
            expect(parsedUrl.hostname).toBe('www.bilibili.com');
            expect(parsedUrl.pathname).toMatch(/^\/video\/.+/);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('URL应该始终使用HTTPS协议', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }),
          (videoId) => {
            const url = videoService.getVideoUrl(videoId);

            // 验证使用HTTPS协议
            expect(url).toMatch(/^https:/);
            
            const parsedUrl = new URL(url);
            expect(parsedUrl.protocol).toBe('https:');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('URL应该始终指向www.bilibili.com域名', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }),
          (videoId) => {
            const url = videoService.getVideoUrl(videoId);

            const parsedUrl = new URL(url);
            expect(parsedUrl.hostname).toBe('www.bilibili.com');
            expect(parsedUrl.host).toBe('www.bilibili.com');
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
