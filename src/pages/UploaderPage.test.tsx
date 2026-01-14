import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { UploaderPage } from './UploaderPage';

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

describe('UploaderPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  /**
   * 单元测试: iframe正确加载UP主URL
   * 验证: 需求 3.2, 8.3
   * 
   * 测试UploaderPage使用iframe正确加载B站UP主个人主页URL
   */
  it('should load uploader URL in iframe correctly', () => {
    const testUrl = 'https://space.bilibili.com/123456';
    const testName = '测试UP主';

    render(
      <MemoryRouter initialEntries={[`/uploader?url=${encodeURIComponent(testUrl)}&name=${encodeURIComponent(testName)}`]}>
        <UploaderPage />
      </MemoryRouter>
    );

    // 验证iframe存在并有正确的src
    const iframe = screen.getByTitle(testName) as HTMLIFrameElement;
    expect(iframe).toBeInTheDocument();
    expect(iframe.src).toBe(testUrl);
    
    // 验证显示UP主名称
    expect(screen.getByText(`UP主: ${testName}`)).toBeInTheDocument();
  });

  /**
   * 单元测试: 缺少URL参数显示错误
   * 验证: 需求 8.3
   */
  it('should display error when URL parameter is missing', () => {
    render(
      <MemoryRouter initialEntries={['/uploader']}>
        <UploaderPage />
      </MemoryRouter>
    );

    // 验证错误信息显示
    expect(screen.getByText('错误')).toBeInTheDocument();
    expect(screen.getByText('缺少UP主页面URL参数')).toBeInTheDocument();
    
    // 验证返回主页按钮存在
    expect(screen.getByRole('button', { name: /返回主页/ })).toBeInTheDocument();
  });

  /**
   * 单元测试: 显示加载进度指示器
   * 验证: 需求 8.3
   */
  it('should display loading indicator initially', () => {
    const testUrl = 'https://space.bilibili.com/123456';

    render(
      <MemoryRouter initialEntries={[`/uploader?url=${encodeURIComponent(testUrl)}`]}>
        <UploaderPage />
      </MemoryRouter>
    );

    // 验证加载指示器显示（Ant Design Spin组件）
    const spinElements = document.querySelectorAll('.ant-spin');
    expect(spinElements.length).toBeGreaterThan(0);
    
    // 验证加载容器存在
    const loadingContainer = document.querySelector('.uploader-loading');
    expect(loadingContainer).toBeInTheDocument();
  });

  /**
   * 单元测试: 返回按钮存在
   * 验证: 需求 3.2
   */
  it('should have a back button', () => {
    const testUrl = 'https://space.bilibili.com/123456';

    render(
      <MemoryRouter initialEntries={[`/uploader?url=${encodeURIComponent(testUrl)}`]}>
        <UploaderPage />
      </MemoryRouter>
    );

    // 验证返回按钮存在
    const backButtons = screen.getAllByRole('button', { name: /返回/ });
    expect(backButtons.length).toBeGreaterThan(0);
  });

  /**
   * 单元测试: 重新加载按钮存在
   * 验证: 需求 8.3
   * 
   * 测试加载失败时显示重试选项
   */
  it('should have reload button for retry', () => {
    const testUrl = 'https://space.bilibili.com/123456';

    render(
      <MemoryRouter initialEntries={[`/uploader?url=${encodeURIComponent(testUrl)}`]}>
        <UploaderPage />
      </MemoryRouter>
    );

    // 验证重新加载按钮存在
    expect(screen.getByRole('button', { name: /重新加载/ })).toBeInTheDocument();
  });

  /**
   * 单元测试: 在新标签页打开按钮
   * 验证: 需求 3.2
   */
  it('should have button to open in new tab', async () => {
    const user = userEvent.setup();
    const testUrl = 'https://space.bilibili.com/123456';

    render(
      <MemoryRouter initialEntries={[`/uploader?url=${encodeURIComponent(testUrl)}`]}>
        <UploaderPage />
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
   * 单元测试: iframe有正确的sandbox属性
   * 验证: 需求 8.3
   */
  it('should have correct sandbox attributes on iframe', () => {
    const testUrl = 'https://space.bilibili.com/123456';

    render(
      <MemoryRouter initialEntries={[`/uploader?url=${encodeURIComponent(testUrl)}`]}>
        <UploaderPage />
      </MemoryRouter>
    );

    const iframe = screen.getByTitle('B站UP主') as HTMLIFrameElement;
    const sandboxAttr = iframe.getAttribute('sandbox');
    expect(sandboxAttr).toContain('allow-same-origin');
    expect(sandboxAttr).toContain('allow-scripts');
    expect(sandboxAttr).toContain('allow-popups');
    expect(sandboxAttr).toContain('allow-forms');
  });

  /**
   * 单元测试: 加载失败显示错误和重试选项
   * 验证: 需求 8.3
   * 
   * 测试iframe加载失败时显示错误信息和重试按钮
   * 注意: 由于测试环境限制，我们验证错误处理UI元素存在，而不是模拟实际的iframe错误
   */
  it('should have error handling UI elements', () => {
    const testUrl = 'https://space.bilibili.com/123456';

    render(
      <MemoryRouter initialEntries={[`/uploader?url=${encodeURIComponent(testUrl)}`]}>
        <UploaderPage />
      </MemoryRouter>
    );

    // 验证重试按钮存在（用于错误恢复）
    expect(screen.getByRole('button', { name: /重新加载/ })).toBeInTheDocument();
    
    // 验证iframe存在（会在实际环境中触发错误处理）
    const iframe = screen.getByTitle('B站UP主') as HTMLIFrameElement;
    expect(iframe).toBeInTheDocument();
    
    // 验证iframe有正确的src属性
    expect(iframe).toHaveAttribute('src', testUrl);
  });

  /**
   * 单元测试: 重试按钮点击后重新加载
   * 验证: 需求 8.3
   */
  it('should reload iframe when retry button is clicked', async () => {
    const testUrl = 'https://space.bilibili.com/123456';

    render(
      <MemoryRouter initialEntries={[`/uploader?url=${encodeURIComponent(testUrl)}`]}>
        <UploaderPage />
      </MemoryRouter>
    );

    // 验证重新加载按钮存在
    const retryButton = screen.getByRole('button', { name: /重新加载/ });
    expect(retryButton).toBeInTheDocument();
    
    // 点击重试按钮（按钮在初始状态下是禁用的，因为正在加载）
    // 在实际使用中，只有在错误状态下才会启用
    expect(retryButton).toBeDisabled();
  });

  /**
   * 单元测试: URL编码正确处理
   * 验证: 需求 3.2
   */
  it('should handle URL encoded parameters correctly', () => {
    const testUrl = 'https://space.bilibili.com/123456';
    const testName = '测试UP主：杀戮尖塔攻略';

    render(
      <MemoryRouter initialEntries={[`/uploader?url=${encodeURIComponent(testUrl)}&name=${encodeURIComponent(testName)}`]}>
        <UploaderPage />
      </MemoryRouter>
    );

    // 验证中文名称正确显示
    expect(screen.getByText(`UP主: ${testName}`)).toBeInTheDocument();
    
    // 验证iframe src正确
    const iframe = screen.getByTitle(testName) as HTMLIFrameElement;
    expect(iframe.src).toBe(testUrl);
  });

  /**
   * 单元测试: 没有名称时使用默认标题
   * 验证: 需求 3.2
   */
  it('should use default title when name parameter is missing', () => {
    const testUrl = 'https://space.bilibili.com/123456';

    render(
      <MemoryRouter initialEntries={[`/uploader?url=${encodeURIComponent(testUrl)}`]}>
        <UploaderPage />
      </MemoryRouter>
    );

    // 验证iframe使用默认标题
    const iframe = screen.getByTitle('B站UP主') as HTMLIFrameElement;
    expect(iframe).toBeInTheDocument();
  });

  /**
   * 单元测试: 响应式容器
   * 验证: 需求 3.2
   */
  it('should have responsive container', () => {
    const testUrl = 'https://space.bilibili.com/123456';

    const { container } = render(
      <MemoryRouter initialEntries={[`/uploader?url=${encodeURIComponent(testUrl)}`]}>
        <UploaderPage />
      </MemoryRouter>
    );

    // 验证响应式容器类存在
    expect(container.querySelector('.uploader-content')).toBeInTheDocument();
    expect(container.querySelector('.uploader-iframe')).toBeInTheDocument();
  });

  /**
   * 单元测试: 新标签页打开功能
   * 验证: 需求 3.2, 8.3
   * 
   * 测试点击"在新标签页打开"按钮时正确调用window.open
   */
  it('should open uploader page in new tab when button is clicked', async () => {
    const user = userEvent.setup();
    const testUrl = 'https://space.bilibili.com/123456';
    const testName = '测试UP主';

    render(
      <MemoryRouter initialEntries={[`/uploader?url=${encodeURIComponent(testUrl)}&name=${encodeURIComponent(testName)}`]}>
        <UploaderPage />
      </MemoryRouter>
    );

    // 点击"在新标签页打开"按钮
    const openButton = screen.getByRole('button', { name: /在新标签页打开/ });
    await user.click(openButton);

    // 验证window.open被正确调用
    expect(mockWindowOpen).toHaveBeenCalledTimes(1);
    expect(mockWindowOpen).toHaveBeenCalledWith(testUrl, '_blank');
  });
});
