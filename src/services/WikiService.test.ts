/**
 * WikiService 属性测试
 * Feature: slay-the-spire-guide-app, Property 1: 搜索URL生成正确性
 * 验证: 需求 1.1, 1.4
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { WikiService } from './WikiService';

describe('WikiService 属性测试', () => {
  const wikiService = new WikiService();
  const WIKI_BASE_URL = 'https://sts.huijiwiki.com/wiki';

  describe('Property 1: 搜索URL生成正确性', () => {
    it('对于任何非空搜索词，生成的Wiki URL应符合正确格式', () => {
      fc.assert(
        fc.property(
          // 生成非空字符串作为搜索词
          fc.string({ minLength: 1, maxLength: 100 }),
          (searchTerm) => {
            // 调用searchWiki方法
            const generatedUrl = wikiService.searchWiki(searchTerm);

            // 验证URL格式正确
            expect(generatedUrl).toBeDefined();
            expect(typeof generatedUrl).toBe('string');
            expect(generatedUrl.length).toBeGreaterThan(0);

            // 验证URL以正确的基础URL开头
            expect(generatedUrl).toMatch(new RegExp(`^${WIKI_BASE_URL}/`));

            // 验证URL可以被正确解析
            const url = new URL(generatedUrl);
            expect(url.protocol).toBe('https:');
            expect(url.hostname).toBe('sts.huijiwiki.com');
            
            // 验证搜索词被正确编码
            const encodedSearchTerm = encodeURIComponent(searchTerm);
            expect(generatedUrl).toBe(`${WIKI_BASE_URL}/${encodedSearchTerm}`);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('对于任何非空搜索词，getWikiUrl方法应生成正确的URL', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 100 }),
          (content) => {
            const generatedUrl = wikiService.getWikiUrl(content);

            // 验证URL格式
            expect(generatedUrl).toBeDefined();
            expect(generatedUrl).toMatch(new RegExp(`^${WIKI_BASE_URL}/`));

            // 验证URL可以被URL构造函数解析（说明格式有效）
            expect(() => new URL(generatedUrl)).not.toThrow();

            // 验证内容被正确编码
            const encodedContent = encodeURIComponent(content);
            expect(generatedUrl).toBe(`${WIKI_BASE_URL}/${encodedContent}`);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('对于包含中文字符的搜索词，应正确进行URL编码', () => {
      fc.assert(
        fc.property(
          // 生成包含中文字符的字符串
          fc.string({ minLength: 1, maxLength: 50 }).map(str => {
            // 在字符串中随机插入中文字符
            const chineseChars = ['卡', '牌', '遗', '物', '药', '水', '敌', '人', '战', '士'];
            const randomChinese = chineseChars[Math.floor(Math.random() * chineseChars.length)];
            return str + randomChinese;
          }),
          (chineseSearchTerm) => {
            const generatedUrl = wikiService.searchWiki(chineseSearchTerm);

            // 验证URL可以被解析
            const url = new URL(generatedUrl);
            expect(url.href).toBe(generatedUrl);

            // 验证中文字符被正确编码
            const encodedTerm = encodeURIComponent(chineseSearchTerm);
            expect(generatedUrl).toContain(encodedTerm);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('对于包含特殊字符的搜索词，应正确进行URL编码', () => {
      fc.assert(
        fc.property(
          // 生成包含特殊字符的字符串
          fc.string({ minLength: 1, maxLength: 50 }).map(str => {
            // 在字符串中随机插入特殊字符
            const specialChars = [' ', '/', '?', '#', '&', '=', '+', '%'];
            const randomSpecial = specialChars[Math.floor(Math.random() * specialChars.length)];
            return str + randomSpecial;
          }),
          (specialSearchTerm) => {
            const generatedUrl = wikiService.searchWiki(specialSearchTerm);

            // 验证URL可以被解析
            expect(() => new URL(generatedUrl)).not.toThrow();

            // 验证特殊字符被正确编码
            const encodedTerm = encodeURIComponent(specialSearchTerm);
            expect(generatedUrl).toBe(`${WIKI_BASE_URL}/${encodedTerm}`);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
