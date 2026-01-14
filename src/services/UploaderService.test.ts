/**
 * UploaderService 属性测试
 * Feature: slay-the-spire-guide-app, Property 5: UP主点击导航
 * Feature: slay-the-spire-guide-app, Property 9: URL有效性（UP主URL部分）
 * 验证: 需求 3.2, 8.4
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { UploaderService } from './UploaderService';

describe('UploaderService 属性测试', () => {
  const uploaderService = new UploaderService();

  describe('Property 5: UP主点击导航', () => {
    it('对于任何UP主ID，getUploaderUrl应生成正确的B站个人主页URL', () => {
      fc.assert(
        fc.property(
          // 生成随机的UP主ID（数字字符串）
          fc.integer({ min: 1, max: 999999999 }).map(n => n.toString()),
          (uploaderId) => {
            const url = uploaderService.getUploaderUrl(uploaderId);

            // 验证URL格式正确
            expect(url).toBeDefined();
            expect(typeof url).toBe('string');
            expect(url).toBe(`https://space.bilibili.com/${uploaderId}`);

            // 验证URL可以被解析
            const parsedUrl = new URL(url);
            expect(parsedUrl.protocol).toBe('https:');
            expect(parsedUrl.hostname).toBe('space.bilibili.com');
            expect(parsedUrl.pathname).toBe(`/${uploaderId}`);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('对于任何有效的UP主ID，生成的URL应该符合B站个人主页URL格式', () => {
      fc.assert(
        fc.property(
          // 生成各种格式的UP主ID
          fc.oneof(
            fc.integer({ min: 1, max: 999999999 }).map(n => n.toString()),
            fc.string({ minLength: 1, maxLength: 20 })
          ),
          (uploaderId) => {
            const url = uploaderService.getUploaderUrl(uploaderId);

            // 验证URL以正确的前缀开始
            expect(url).toMatch(/^https:\/\/space\.bilibili\.com\//);

            // 验证URL包含UP主ID
            expect(url).toContain(uploaderId);

            // 验证URL可以被正确解析
            expect(() => new URL(url)).not.toThrow();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('对于数字格式的UP主ID，URL应该正确包含该ID', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 999999999 }),
          (uploaderId) => {
            const url = uploaderService.getUploaderUrl(uploaderId.toString());

            // 验证URL包含UP主ID
            expect(url).toContain(uploaderId.toString());

            // 验证URL路径正确
            const parsedUrl = new URL(url);
            expect(parsedUrl.pathname).toBe(`/${uploaderId}`);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 9: URL有效性（UP主URL部分）', () => {
    it('对于任何UP主ID，生成的URL应该是有效的URL格式', () => {
      fc.assert(
        fc.property(
          // 生成字母数字字符串作为UP主ID
          fc.array(
            fc.oneof(
              fc.integer({ min: 0, max: 9 }).map(n => n.toString()),
              fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', 'A', 'B', 'C', 'D', 'E', 'F', 'x', 'y', 'z', '_', '-')
            ),
            { minLength: 1, maxLength: 50 }
          ).map(arr => arr.join('')),
          (uploaderId) => {
            const url = uploaderService.getUploaderUrl(uploaderId);

            // 验证URL是有效的URL格式
            expect(() => new URL(url)).not.toThrow();

            // 验证URL结构
            const parsedUrl = new URL(url);
            expect(parsedUrl.protocol).toBe('https:');
            expect(parsedUrl.hostname).toBe('space.bilibili.com');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('生成的URL应该符合B站个人主页URL的规范格式', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 999999999 }).map(n => n.toString()),
          (uploaderId) => {
            const url = uploaderService.getUploaderUrl(uploaderId);

            // 验证URL格式符合规范
            expect(url).toMatch(/^https:\/\/space\.bilibili\.com\/.+$/);

            // 验证URL不包含多余的斜杠或参数
            const parsedUrl = new URL(url);
            expect(parsedUrl.search).toBe(''); // 没有查询参数
            expect(parsedUrl.hash).toBe(''); // 没有hash
            
            // 验证路径格式正确
            expect(parsedUrl.pathname).toBe(`/${uploaderId}`);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('URL应该始终使用HTTPS协议', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          (uploaderId) => {
            const url = uploaderService.getUploaderUrl(uploaderId);

            // 验证使用HTTPS协议
            expect(url).toMatch(/^https:/);
            
            const parsedUrl = new URL(url);
            expect(parsedUrl.protocol).toBe('https:');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('URL应该始终指向space.bilibili.com域名', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          (uploaderId) => {
            const url = uploaderService.getUploaderUrl(uploaderId);

            const parsedUrl = new URL(url);
            expect(parsedUrl.hostname).toBe('space.bilibili.com');
            expect(parsedUrl.host).toBe('space.bilibili.com');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('对于包含特殊字符的UP主ID，URL应该保持有效', () => {
      fc.assert(
        fc.property(
          // 生成包含安全字符的字符串（只使用字母数字和安全符号）
          fc.array(
            fc.oneof(
              fc.integer({ min: 0, max: 9 }).map(n => n.toString()),
              fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', 'A', 'B', 'C', 'D', 'E', 'F', 'x', 'y', 'z', '_', '-')
            ),
            { minLength: 1, maxLength: 30 }
          ).map(arr => arr.join('') + 'test'),
          (uploaderId) => {
            const url = uploaderService.getUploaderUrl(uploaderId);

            // 验证URL仍然有效
            expect(() => new URL(url)).not.toThrow();

            // 验证基本结构正确
            const parsedUrl = new URL(url);
            expect(parsedUrl.hostname).toBe('space.bilibili.com');
            expect(parsedUrl.pathname).toMatch(/^\/.+/);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('对于纯数字UP主ID，URL路径应该只包含该数字', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 999999999 }),
          (uploaderId) => {
            const url = uploaderService.getUploaderUrl(uploaderId.toString());

            const parsedUrl = new URL(url);
            // 路径应该是 /{uploaderId}，没有其他内容
            expect(parsedUrl.pathname).toBe(`/${uploaderId}`);
            expect(parsedUrl.pathname.split('/').length).toBe(2); // 只有空字符串和ID
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
