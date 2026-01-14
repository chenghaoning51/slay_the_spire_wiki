/**
 * WikiPage 属性测试
 * Feature: slay-the-spire-guide-app, Property 8: 外部内容加载失败处理
 * 验证: 需求 8.3
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as fc from 'fast-check';
import { WikiPage } from './WikiPage';

// Mock window.matchMedia for Ant Design
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

describe('WikiPage 属性测试', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Property 8: 外部内容加载失败处理', () => {
    /**
     * 属性测试: 对于任何外部内容加载失败的情况，系统应当显示错误说明并提供重试选项
     * 
     * 测试策略:
     * 1. 生成各种有效和无效的URL
     * 2. 验证页面始终提供重试机制
     * 3. 验证错误处理UI元素存在
     */
    it('对于任何Wiki URL，页面应当提供重试选项', () => {
      fc.assert(
        fc.property(
          // 生成各种URL字符串（过滤掉纯空白字符）
          fc.oneof(
            // 有效的Wiki URL
            fc.string({ minLength: 1, maxLength: 50 })
              .filter(s => s.trim().length > 0)
              .map(path => 
                `https://sts.huijiwiki.com/wiki/${encodeURIComponent(path)}`
              ),
            // 包含中文的URL
            fc.array(fc.constantFrom('卡牌', '遗物', '药水', '敌人', '战士', '猎手'), { minLength: 1, maxLength: 3 })
              .map(words => `https://sts.huijiwiki.com/wiki/${encodeURIComponent(words.join(''))}`)
          ),
          (wikiUrl) => {
            // 渲染WikiPage组件
            render(
              <MemoryRouter initialEntries={[`/wiki?url=${encodeURIComponent(wikiUrl)}`]}>
                <WikiPage />
              </MemoryRouter>
            );

            // 验证重新加载按钮存在（重试选项）
            const reloadButtons = screen.getAllByRole('button', { name: /重新加载/ });
            expect(reloadButtons.length).toBeGreaterThan(0);

            // 验证iframe存在（用于加载外部内容）
            const iframe = screen.getByTitle('灰机Wiki') as HTMLIFrameElement;
            expect(iframe).toBeInTheDocument();
            expect(iframe.src).toBe(wikiUrl);

            // 验证返回按钮存在（提供退出选项）
            const backButtons = screen.getAllByRole('button', { name: /返回/ });
            expect(backButtons.length).toBeGreaterThan(0);

            // 清理
            cleanup();
          }
        ),
        { numRuns: 50 }
      );
    }, 10000);

    /**
     * 属性测试: 对于缺少URL参数的情况，应显示错误信息
     */
    it('对于缺少URL参数的情况，应显示错误说明', () => {
      // 渲染没有URL参数的WikiPage
      render(
        <MemoryRouter initialEntries={['/wiki']}>
          <WikiPage />
        </MemoryRouter>
      );

      // 验证错误信息显示
      expect(screen.getByText('错误')).toBeInTheDocument();
      expect(screen.getByText('缺少Wiki页面URL参数')).toBeInTheDocument();

      // 验证提供返回选项
      expect(screen.getByRole('button', { name: /返回主页/ })).toBeInTheDocument();
    });

    /**
     * 属性测试: 对于任何URL，页面应提供在新标签页打开的选项
     */
    it('对于任何Wiki URL，应提供在新标签页打开的选项', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 })
            .filter(s => s.trim().length > 0)
            .map(path => 
              `https://sts.huijiwiki.com/wiki/${encodeURIComponent(path)}`
            ),
          (wikiUrl) => {
            render(
              <MemoryRouter initialEntries={[`/wiki?url=${encodeURIComponent(wikiUrl)}`]}>
                <WikiPage />
              </MemoryRouter>
            );

            // 验证"在新标签页打开"按钮存在
            const openButton = screen.getByRole('button', { name: /在新标签页打开/ });
            expect(openButton).toBeInTheDocument();

            cleanup();
          }
        ),
        { numRuns: 50 }
      );
    }, 10000);

    /**
     * 属性测试: iframe应有正确的安全属性
     */
    it('对于任何Wiki URL，iframe应有正确的sandbox安全属性', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 })
            .filter(s => s.trim().length > 0)
            .map(path => 
              `https://sts.huijiwiki.com/wiki/${encodeURIComponent(path)}`
            ),
          (wikiUrl) => {
            render(
              <MemoryRouter initialEntries={[`/wiki?url=${encodeURIComponent(wikiUrl)}`]}>
                <WikiPage />
              </MemoryRouter>
            );

            const iframe = screen.getByTitle('灰机Wiki') as HTMLIFrameElement;
            const sandboxAttr = iframe.getAttribute('sandbox');
            
            // 验证必要的sandbox属性存在
            expect(sandboxAttr).toContain('allow-same-origin');
            expect(sandboxAttr).toContain('allow-scripts');
            expect(sandboxAttr).toContain('allow-popups');
            expect(sandboxAttr).toContain('allow-forms');

            cleanup();
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * 属性测试: 对于包含特殊字符的URL，应正确处理
     */
    it('对于包含特殊字符的URL，应正确加载', () => {
      fc.assert(
        fc.property(
          // 生成包含特殊字符的路径
          fc.record({
            base: fc.constantFrom('卡牌', '遗物', '药水', '敌人'),
            special: fc.constantFrom('&', '=', '?', '#', '%', '+'),
          }).map(({ base, special }) => 
            `https://sts.huijiwiki.com/wiki/${encodeURIComponent(base + special)}`
          ),
          (wikiUrl) => {
            render(
              <MemoryRouter initialEntries={[`/wiki?url=${encodeURIComponent(wikiUrl)}`]}>
                <WikiPage />
              </MemoryRouter>
            );

            // 验证iframe正确加载URL
            const iframe = screen.getByTitle('灰机Wiki') as HTMLIFrameElement;
            expect(iframe).toBeInTheDocument();
            expect(iframe.src).toBe(wikiUrl);

            // 验证重试选项存在
            const reloadButtons = screen.getAllByRole('button', { name: /重新加载/ });
            expect(reloadButtons.length).toBeGreaterThan(0);

            cleanup();
          }
        ),
        { numRuns: 50 }
      );
    }, 10000);

    /**
     * 属性测试: 对于任何非空查询词，应正确显示在标题中
     */
    it('对于任何非空查询词，应在页面标题中正确显示', () => {
      fc.assert(
        fc.property(
          fc.record({
            url: fc.string({ minLength: 1, maxLength: 50 })
              .filter(s => s.trim().length > 0)
              .map(path => 
                `https://sts.huijiwiki.com/wiki/${encodeURIComponent(path)}`
              ),
            query: fc.string({ minLength: 1, maxLength: 30 })
              .filter(s => s.trim().length > 0),
          }),
          ({ url, query }) => {
            render(
              <MemoryRouter initialEntries={[`/wiki?url=${encodeURIComponent(url)}&query=${encodeURIComponent(query)}`]}>
                <WikiPage />
              </MemoryRouter>
            );

            // 验证查询词显示在标题中（使用正则表达式匹配，允许空白字符差异）
            const titleRegex = new RegExp(`搜索:\\s*${query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
            const titles = screen.getAllByText(titleRegex);
            expect(titles.length).toBeGreaterThan(0);

            cleanup();
          }
        ),
        { numRuns: 50 }
      );
    }, 10000);
  });
});
