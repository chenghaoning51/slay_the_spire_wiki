import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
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

// Mock window.open
const mockWindowOpen = vi.fn();
Object.defineProperty(window, 'open', {
  writable: true,
  value: mockWindowOpen,
});

describe('WikiPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  /**
   * 单元测试: iframe正确加载URL
   * 验证: 需求 8.2
   * 
   * 测试WikiPage使用iframe正确加载Wiki URL
   */
  it('should load Wiki URL in iframe correctly', () => {
    const testUrl = 'https://sts.huijiwiki.com/wiki/%E6%89%93%E5%87%BB';
    const testQuery = '打击';

    render(
      <MemoryRouter initialEntries={[`/wiki?url=${encodeURIComponent(testUrl)}&query=${encodeURIComponent(testQuery)}`]}>
        <WikiPage />
      </MemoryRouter>
    );

    // 验证iframe存在并有正确的src
    const iframe = screen.getByTitle('灰机Wiki') as HTMLIFrameElement;
    expect(iframe).toBeInTheDocument();
    expect(iframe.src).toBe(testUrl);
    
    // 验证显示搜索关键词
    expect(screen.getByText(`搜索: ${testQuery}`)).toBeInTheDocument();
  });

  /**
   * 单元测试: 缺少URL参数显示错误
   * 验证: 需求 8.3
   */
  it('should display error when URL parameter is missing', () => {
    render(
      <MemoryRouter initialEntries={['/wiki']}>
        <WikiPage />
      </MemoryRouter>
    );

    // 验证错误信息显示
    expect(screen.getByText('错误')).toBeInTheDocument();
    expect(screen.getByText('缺少Wiki页面URL参数')).toBeInTheDocument();
    
    // 验证返回主页按钮存在
    expect(screen.getByRole('button', { name: /返回主页/ })).toBeInTheDocument();
  });

  /**
   * 单元测试: 显示加载进度指示器
   * 验证: 需求 8.2
   */
  it('should display loading indicator initially', () => {
    const testUrl = 'https://sts.huijiwiki.com/wiki/test';

    render(
      <MemoryRouter initialEntries={[`/wiki?url=${encodeURIComponent(testUrl)}`]}>
        <WikiPage />
      </MemoryRouter>
    );

    // 验证加载指示器显示（Ant Design Spin组件）
    const spinElements = document.querySelectorAll('.ant-spin');
    expect(spinElements.length).toBeGreaterThan(0);
  });

  /**
   * 单元测试: 返回按钮存在
   * 验证: 需求 1.4
   */
  it('should have a back button', () => {
    const testUrl = 'https://sts.huijiwiki.com/wiki/test';

    render(
      <MemoryRouter initialEntries={[`/wiki?url=${encodeURIComponent(testUrl)}`]}>
        <WikiPage />
      </MemoryRouter>
    );

    // 验证返回按钮存在
    const backButtons = screen.getAllByRole('button', { name: /返回/ });
    expect(backButtons.length).toBeGreaterThan(0);
  });

  /**
   * 单元测试: 在新标签页打开按钮
   * 验证: 需求 1.4
   */
  it('should have button to open in new tab', async () => {
    const user = userEvent.setup();
    const testUrl = 'https://sts.huijiwiki.com/wiki/test';

    render(
      <MemoryRouter initialEntries={[`/wiki?url=${encodeURIComponent(testUrl)}`]}>
        <WikiPage />
      </MemoryRouter>
    );

    // 验证"在新标签页打开"按钮存在
    const openButton = screen.getByRole('button', { name: /在新标签页打开/ });
    expect(openButton).toBeInTheDocument();

    // 点击按钮
    await user.click(openButton);

    // 验证window.open被调用
    expect(mockWindowOpen).toHaveBeenCalledWith(testUrl, '_blank');
  });

  /**
   * 单元测试: 重新加载按钮存在
   * 验证: 需求 8.3
   */
  it('should have reload button', () => {
    const testUrl = 'https://sts.huijiwiki.com/wiki/test';

    render(
      <MemoryRouter initialEntries={[`/wiki?url=${encodeURIComponent(testUrl)}`]}>
        <WikiPage />
      </MemoryRouter>
    );

    // 验证重新加载按钮存在
    expect(screen.getByRole('button', { name: /重新加载/ })).toBeInTheDocument();
  });

  /**
   * 单元测试: iframe有正确的sandbox属性
   * 验证: 需求 8.2
   */
  it('should have correct sandbox attributes on iframe', () => {
    const testUrl = 'https://sts.huijiwiki.com/wiki/test';

    render(
      <MemoryRouter initialEntries={[`/wiki?url=${encodeURIComponent(testUrl)}`]}>
        <WikiPage />
      </MemoryRouter>
    );

    const iframe = screen.getByTitle('灰机Wiki') as HTMLIFrameElement;
    const sandboxAttr = iframe.getAttribute('sandbox');
    expect(sandboxAttr).toContain('allow-same-origin');
    expect(sandboxAttr).toContain('allow-scripts');
    expect(sandboxAttr).toContain('allow-popups');
    expect(sandboxAttr).toContain('allow-forms');
  });

  /**
   * 单元测试: URL编码正确处理
   * 验证: 需求 1.1
   */
  it('should handle URL encoded parameters correctly', () => {
    const testUrl = 'https://sts.huijiwiki.com/wiki/%E6%89%93%E5%87%BB';
    const testQuery = '打击';

    render(
      <MemoryRouter initialEntries={[`/wiki?url=${encodeURIComponent(testUrl)}&query=${encodeURIComponent(testQuery)}`]}>
        <WikiPage />
      </MemoryRouter>
    );

    // 验证中文查询词正确显示
    expect(screen.getByText(`搜索: ${testQuery}`)).toBeInTheDocument();
    
    // 验证iframe src正确
    const iframe = screen.getByTitle('灰机Wiki') as HTMLIFrameElement;
    expect(iframe.src).toBe(testUrl);
  });
});
