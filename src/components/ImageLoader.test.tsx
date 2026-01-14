/**
 * ImageLoader 单元测试
 * 测试特定示例和边缘情况
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ImageLoader } from './ImageLoader';

// Mock window.matchMedia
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
    // 立即触发回调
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

describe('ImageLoader 单元测试', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('基本渲染', () => {
    it('应该渲染占位图当图片正在加载时', () => {
      render(
        <ImageLoader
          src="https://example.com/image.jpg"
          alt="Test image"
          lazyLoad={false}
        />
      );

      // 初始状态应该显示加载中
      expect(screen.getByText('加载中...')).toBeInTheDocument();
    });

    it('应该显示自定义className', () => {
      const { container } = render(
        <ImageLoader
          src="https://example.com/image.jpg"
          alt="Test image"
          className="custom-class"
          lazyLoad={false}
        />
      );

      const imageLoader = container.querySelector('.image-loader');
      expect(imageLoader).toHaveClass('custom-class');
    });
  });

  describe('错误处理', () => {
    it('应该显示错误状态当图片加载失败', async () => {
      render(
        <ImageLoader
          src="https://example.com/nonexistent.jpg"
          alt="Test image"
          config={{ timeout: 200, maxRetries: 0 }}
          lazyLoad={false}
        />
      );

      await waitFor(
        () => {
          expect(screen.getByText('图片加载失败')).toBeInTheDocument();
        },
        { timeout: 1500 }
      );

      expect(screen.getByText('⚠️')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /重试/ })).toBeInTheDocument();
    });

    it('应该调用onError回调当加载失败', async () => {
      const onErrorMock = vi.fn();

      render(
        <ImageLoader
          src="https://example.com/error.jpg"
          alt="Test image"
          config={{ timeout: 200, maxRetries: 0 }}
          onError={onErrorMock}
          lazyLoad={false}
        />
      );

      await waitFor(
        () => {
          expect(onErrorMock).toHaveBeenCalled();
        },
        { timeout: 1500 }
      );

      expect(onErrorMock.mock.calls[0][0]).toBeInstanceOf(Error);
    });
  });

  describe('重试功能', () => {
    it('应该在点击重试按钮后重新加载图片', async () => {
      const user = userEvent.setup();
      const onErrorMock = vi.fn();

      render(
        <ImageLoader
          src="https://example.com/retry-test.jpg"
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

      // 应该显示加载状态
      await waitFor(
        () => {
          expect(screen.getByText('加载中...')).toBeInTheDocument();
        },
        { timeout: 500 }
      );

      // 等待再次失败
      await waitFor(
        () => {
          expect(screen.getByText('图片加载失败')).toBeInTheDocument();
        },
        { timeout: 1500 }
      );

      // 验证onError被再次调用
      expect(onErrorMock.mock.calls.length).toBeGreaterThan(initialErrorCount);
    });
  });

  describe('懒加载', () => {
    it('应该支持禁用懒加载', () => {
      render(
        <ImageLoader
          src="https://example.com/no-lazy.jpg"
          alt="Test image"
          lazyLoad={false}
        />
      );

      // 应该立即开始加载（显示加载状态）
      expect(screen.getByText('加载中...')).toBeInTheDocument();
    });

    it('应该在启用懒加载时使用IntersectionObserver', () => {
      render(
        <ImageLoader
          src="https://example.com/lazy.jpg"
          alt="Test image"
          lazyLoad={true}
        />
      );

      // 由于我们的mock会立即触发，应该看到加载状态
      expect(screen.getByText('加载中...')).toBeInTheDocument();
    });
  });

  describe('配置选项', () => {
    it('应该使用自定义超时配置', async () => {
      const customTimeout = 300;

      render(
        <ImageLoader
          src="https://example.com/timeout-test.jpg"
          alt="Test image"
          config={{ timeout: customTimeout, maxRetries: 0 }}
          lazyLoad={false}
        />
      );

      await waitFor(
        () => {
          expect(screen.getByText('图片加载失败')).toBeInTheDocument();
        },
        { timeout: customTimeout + 1000 }
      );
    });

    it('应该使用自定义maxRetries配置', async () => {
      render(
        <ImageLoader
          src="https://example.com/retry-config.jpg"
          alt="Test image"
          config={{ timeout: 200, maxRetries: 0 }}
          lazyLoad={false}
        />
      );

      // 应该快速失败（不重试）
      await waitFor(
        () => {
          expect(screen.getByText('图片加载失败')).toBeInTheDocument();
        },
        { timeout: 1000 }
      );
    });
  });

  describe('可访问性', () => {
    it('重试按钮应该有正确的aria-label', async () => {
      render(
        <ImageLoader
          src="https://example.com/a11y-test.jpg"
          alt="Test image"
          config={{ timeout: 200, maxRetries: 0 }}
          lazyLoad={false}
        />
      );

      await waitFor(
        () => {
          expect(screen.getByText('图片加载失败')).toBeInTheDocument();
        },
        { timeout: 1500 }
      );

      const retryButton = screen.getByRole('button', { name: /重试加载图片/ });
      expect(retryButton).toBeInTheDocument();
    });
  });
});
