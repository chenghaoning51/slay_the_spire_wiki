/**
 * ImageLoader 属性测试
 * Feature: slay-the-spire-guide-app, Property 11: 远程图片加载超时
 * Feature: slay-the-spire-guide-app, Property 12: 图片加载失败处理
 * 验证: 需求 9.4, 9.6
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as fc from 'fast-check';
import { ImageLoader } from './ImageLoader';
import { loadImageWithTimeout, loadImageWithRetry } from '../utils/ImageLoadingConfig';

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

// Mock IntersectionObserver
class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | null = null;
  readonly rootMargin: string = '';
  readonly thresholds: ReadonlyArray<number> = [];
  
  constructor(private callback: IntersectionObserverCallback) {}
  
  observe(target: Element): void {
    // 立即触发回调，模拟元素进入视口
    this.callback(
      [
        {
          isIntersecting: true,
          target,
          boundingClientRect: {} as DOMRectReadOnly,
          intersectionRatio: 1,
          intersectionRect: {} as DOMRectReadOnly,
          rootBounds: null,
          time: Date.now(),
        },
      ],
      this
    );
  }
  
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

global.IntersectionObserver = MockIntersectionObserver as any;

describe('ImageLoader 属性测试', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Property 11: 远程图片加载超时', () => {
    /**
     * 属性测试: 对于任何图片URL，如果加载时间超过配置的超时时间，应显示加载失败提示
     * 
     * 测试策略:
     * 1. 生成各种图片URL
     * 2. 设置较短的超时时间
     * 3. 验证超时后显示错误状态
     */
    it('对于任何图片URL，超时后应显示加载失败提示', async () => {
      await fc.assert(
        fc.asyncProperty(
          // 生成各种图片URL
          fc.oneof(
            fc.webUrl({ withFragments: false, withQueryParameters: false })
              .map(url => `${url}/image.jpg`),
            fc.string({ minLength: 5, maxLength: 50 })
              .filter(s => s.trim().length > 0)
              .map(id => `https://example.com/images/${id}.png`)
          ),
          async (imageUrl) => {
            // 使用非常短的超时时间（100ms）来模拟超时
            const shortTimeout = 100;
            
            render(
              <ImageLoader
                src={imageUrl}
                alt="Test image"
                config={{ timeout: shortTimeout, maxRetries: 0 }}
                lazyLoad={false}
              />
            );

            // 等待超时发生
            await waitFor(
              () => {
                // 验证显示错误状态
                expect(screen.getByText('图片加载失败')).toBeInTheDocument();
              },
              { timeout: shortTimeout + 1000 }
            );

            // 验证重试按钮存在
            const retryButton = screen.getByRole('button', { name: /重试/ });
            expect(retryButton).toBeInTheDocument();

            cleanup();
          }
        ),
        { numRuns: 20, timeout: 5000 }
      );
    }, 30000);

    /**
     * 属性测试: 超时时间应该是可配置的
     */
    it('对于不同的超时配置，应该在相应时间后超时', async () => {
      await fc.assert(
        fc.asyncProperty(
          // 生成不同的超时时间（100ms到500ms）
          fc.integer({ min: 100, max: 500 }),
          fc.webUrl({ withFragments: false, withQueryParameters: false })
            .map(url => `${url}/slow-image.jpg`),
          async (timeout, imageUrl) => {
            const startTime = Date.now();
            
            render(
              <ImageLoader
                src={imageUrl}
                alt="Test image"
                config={{ timeout, maxRetries: 0 }}
                lazyLoad={false}
              />
            );

            // 等待错误状态出现
            await waitFor(
              () => {
                expect(screen.getByText('图片加载失败')).toBeInTheDocument();
              },
              { timeout: timeout + 1000 }
            );

            const elapsedTime = Date.now() - startTime;
            
            // 验证实际超时时间在合理范围内（允许一些误差）
            expect(elapsedTime).toBeGreaterThanOrEqual(timeout - 50);
            expect(elapsedTime).toBeLessThan(timeout + 1000);

            cleanup();
          }
        ),
        { numRuns: 10, timeout: 10000 }
      );
    }, 30000);
  });

  describe('Property 12: 图片加载失败处理', () => {
    /**
     * 属性测试: 对于任何图片加载失败的情况，应显示占位图并提供重试选项
     * 
     * 测试策略:
     * 1. 生成各种无效的图片URL
     * 2. 验证显示错误状态
     * 3. 验证重试按钮存在且可点击
     */
    it('对于任何无效图片URL，应显示错误状态和重试按钮', async () => {
      await fc.assert(
        fc.asyncProperty(
          // 生成各种可能导致加载失败的URL
          fc.oneof(
            // 无效的URL格式
            fc.constantFrom(
              'invalid-url',
              'http://',
              'https://',
              '',
              'not-a-url'
            ),
            // 404 URL
            fc.webUrl({ withFragments: false, withQueryParameters: false })
              .map(url => `${url}/nonexistent-${Math.random()}.jpg`),
            // 错误的协议
            fc.string({ minLength: 5, maxLength: 20 })
              .map(path => `ftp://example.com/${path}.jpg`)
          ),
          async (invalidUrl) => {
            // 跳过空字符串，因为组件可能不会尝试加载
            if (!invalidUrl || invalidUrl.trim().length === 0) {
              return true;
            }

            render(
              <ImageLoader
                src={invalidUrl}
                alt="Test image"
                config={{ timeout: 500, maxRetries: 0 }}
                lazyLoad={false}
              />
            );

            // 等待错误状态出现
            await waitFor(
              () => {
                expect(screen.getByText('图片加载失败')).toBeInTheDocument();
              },
              { timeout: 2000 }
            );

            // 验证错误图标存在
            expect(screen.getByText('⚠️')).toBeInTheDocument();

            // 验证重试按钮存在
            const retryButton = screen.getByRole('button', { name: /重试/ });
            expect(retryButton).toBeInTheDocument();

            cleanup();
            return true;
          }
        ),
        { numRuns: 20, timeout: 5000 }
      );
    }, 30000);

    /**
     * 属性测试: 重试按钮应该可以被点击并触发重新加载
     */
    it('对于任何加载失败的图片，点击重试按钮应触发重新加载', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.webUrl({ withFragments: false, withQueryParameters: false })
            .map(url => `${url}/failed-image.jpg`),
          async (imageUrl) => {
            const user = userEvent.setup();
            const onErrorMock = vi.fn();
            
            render(
              <ImageLoader
                src={imageUrl}
                alt="Test image"
                config={{ timeout: 200, maxRetries: 0 }}
                onError={onErrorMock}
                lazyLoad={false}
              />
            );

            // 等待第一次加载失败
            await waitFor(
              () => {
                expect(screen.getByText('图片加载失败')).toBeInTheDocument();
              },
              { timeout: 1500 }
            );

            const initialErrorCount = onErrorMock.mock.calls.length;

            // 点击重试按钮
            const retryButton = screen.getByRole('button', { name: /重试/ });
            await user.click(retryButton);

            // 验证显示加载状态
            await waitFor(
              () => {
                expect(screen.getByText('加载中...')).toBeInTheDocument();
              },
              { timeout: 500 }
            );

            // 等待重试后再次失败
            await waitFor(
              () => {
                expect(screen.getByText('图片加载失败')).toBeInTheDocument();
              },
              { timeout: 1500 }
            );

            // 验证onError被再次调用（重试触发了新的加载尝试）
            expect(onErrorMock.mock.calls.length).toBeGreaterThan(initialErrorCount);

            cleanup();
          }
        ),
        { numRuns: 10, timeout: 10000 }
      );
    }, 30000);

    /**
     * 属性测试: 对于任何图片URL，组件应该提供错误回调
     */
    it('对于任何加载失败的图片，应调用onError回调', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.webUrl({ withFragments: false, withQueryParameters: false })
            .map(url => `${url}/error-image-${Math.random()}.jpg`),
          async (imageUrl) => {
            const onErrorMock = vi.fn();
            
            render(
              <ImageLoader
                src={imageUrl}
                alt="Test image"
                config={{ timeout: 300, maxRetries: 0 }}
                onError={onErrorMock}
                lazyLoad={false}
              />
            );

            // 等待加载失败
            await waitFor(
              () => {
                expect(onErrorMock).toHaveBeenCalled();
              },
              { timeout: 1500 }
            );

            // 验证错误对象被传递
            expect(onErrorMock.mock.calls[0][0]).toBeInstanceOf(Error);

            cleanup();
          }
        ),
        { numRuns: 20, timeout: 5000 }
      );
    }, 30000);

    /**
     * 属性测试: 错误状态应该包含所有必要的UI元素
     */
    it('对于任何加载失败的图片，错误状态应包含图标、文本和重试按钮', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.webUrl({ withFragments: false, withQueryParameters: false })
            .map(url => `${url}/fail-${Date.now()}.jpg`),
          async (imageUrl) => {
            render(
              <ImageLoader
                src={imageUrl}
                alt="Test image"
                config={{ timeout: 200, maxRetries: 0 }}
                lazyLoad={false}
              />
            );

            // 等待错误状态
            await waitFor(
              () => {
                expect(screen.getByText('图片加载失败')).toBeInTheDocument();
              },
              { timeout: 1500 }
            );

            // 验证所有必要的UI元素存在
            expect(screen.getByText('⚠️')).toBeInTheDocument(); // 错误图标
            expect(screen.getByText('图片加载失败')).toBeInTheDocument(); // 错误文本
            expect(screen.getByRole('button', { name: /重试/ })).toBeInTheDocument(); // 重试按钮

            cleanup();
          }
        ),
        { numRuns: 20, timeout: 5000 }
      );
    }, 30000);

    /**
     * 属性测试: 懒加载和非懒加载模式都应该正确处理错误
     */
    it('对于任何加载模式（懒加载或非懒加载），都应正确处理加载失败', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.boolean(), // 是否使用懒加载
          fc.webUrl({ withFragments: false, withQueryParameters: false })
            .map(url => `${url}/test-${Math.random()}.jpg`),
          async (lazyLoad, imageUrl) => {
            render(
              <ImageLoader
                src={imageUrl}
                alt="Test image"
                config={{ timeout: 300, maxRetries: 0 }}
                lazyLoad={lazyLoad}
              />
            );

            // 等待错误状态
            await waitFor(
              () => {
                expect(screen.getByText('图片加载失败')).toBeInTheDocument();
              },
              { timeout: 2000 }
            );

            // 验证重试按钮存在
            expect(screen.getByRole('button', { name: /重试/ })).toBeInTheDocument();

            cleanup();
          }
        ),
        { numRuns: 20, timeout: 5000 }
      );
    }, 30000);
  });

  describe('Property 10: 本地资源限制（部分验证）', () => {
    /**
     * 属性测试: 对于任何远程URL，ImageLoader应该尝试从远程加载
     */
    it('对于任何远程图片URL，应该尝试从远程加载而不是本地', async () => {
      await fc.assert(
        fc.asyncProperty(
          // 生成远程URL（http或https开头）
          fc.webUrl({ withFragments: false, withQueryParameters: false })
            .filter(url => url.startsWith('http://') || url.startsWith('https://'))
            .map(url => `${url}/remote-image.jpg`),
          async (remoteUrl) => {
            const onErrorMock = vi.fn();
            
            render(
              <ImageLoader
                src={remoteUrl}
                alt="Remote image"
                config={{ timeout: 300, maxRetries: 0 }}
                onError={onErrorMock}
                lazyLoad={false}
              />
            );

            // 等待加载尝试（成功或失败）
            await waitFor(
              () => {
                // 应该显示加载中或错误状态（不应该立即显示本地图片）
                const loadingText = screen.queryByText('加载中...');
                const errorText = screen.queryByText('图片加载失败');
                expect(loadingText || errorText).toBeTruthy();
              },
              { timeout: 1500 }
            );

            cleanup();
          }
        ),
        { numRuns: 20, timeout: 5000 }
      );
    }, 30000);
  });
});
