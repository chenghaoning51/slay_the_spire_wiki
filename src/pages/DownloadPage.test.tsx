import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { DownloadPage } from './DownloadPage';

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

describe('DownloadPage', () => {
  const STEAM_URL = 'https://store.steampowered.com/app/646570/Slay_the_Spire/';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  /**
   * 单元测试: Steam链接存在
   * 验证: 需求 5.1
   * 
   * 测试DownloadPage显示Steam购买链接
   */
  it('should display Steam purchase link', () => {
    render(
      <MemoryRouter>
        <DownloadPage />
      </MemoryRouter>
    );

    // 验证Steam链接文本显示
    expect(screen.getByText(new RegExp(STEAM_URL))).toBeInTheDocument();
    
    // 验证购买按钮存在
    const purchaseButton = screen.getByRole('button', { name: /前往 Steam 商店购买/ });
    expect(purchaseButton).toBeInTheDocument();
  });

  /**
   * 单元测试: 说明文字正确
   * 验证: 需求 5.2, 5.3
   * 
   * 测试页面清晰标注这是购买链接而非直接下载
   */
  it('should display correct notice text indicating this is a purchase link', () => {
    render(
      <MemoryRouter>
        <DownloadPage />
      </MemoryRouter>
    );

    // 验证警告说明文字存在
    expect(screen.getByText(/注意：这是购买链接，而非直接下载/)).toBeInTheDocument();
    
    // 验证说明段落存在
    expect(screen.getByText(/您可以在那里查看游戏详情、价格信息并进行购买/)).toBeInTheDocument();
  });

  /**
   * 单元测试: 点击打开外部链接
   * 验证: 需求 5.2
   * 
   * 测试点击购买按钮打开Steam商店页面
   */
  it('should open Steam store page when purchase button is clicked', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <DownloadPage />
      </MemoryRouter>
    );

    // 点击购买按钮
    const purchaseButton = screen.getByRole('button', { name: /前往 Steam 商店购买/ });
    await user.click(purchaseButton);

    // 验证window.open被调用，打开Steam链接
    expect(mockWindowOpen).toHaveBeenCalledWith(STEAM_URL, '_blank');
  });

  /**
   * 单元测试: 返回按钮存在
   * 验证: 基本导航功能
   */
  it('should have a back button', () => {
    render(
      <MemoryRouter>
        <DownloadPage />
      </MemoryRouter>
    );

    // 验证返回按钮存在
    const backButton = screen.getByRole('button', { name: /返回/ });
    expect(backButton).toBeInTheDocument();
  });

  /**
   * 单元测试: 页面标题显示
   * 验证: 基本UI元素
   */
  it('should display page title', () => {
    render(
      <MemoryRouter>
        <DownloadPage />
      </MemoryRouter>
    );

    // 验证页面标题存在
    expect(screen.getByText('获取游戏')).toBeInTheDocument();
  });

  /**
   * 单元测试: 游戏介绍内容存在
   * 验证: 需求 5.1
   */
  it('should display game introduction', () => {
    render(
      <MemoryRouter>
        <DownloadPage />
      </MemoryRouter>
    );

    // 验证游戏介绍标题
    expect(screen.getByText('关于《杀戮尖塔》')).toBeInTheDocument();
    
    // 验证游戏介绍内容
    expect(screen.getByText(/融合了卡牌构筑和Roguelike元素/)).toBeInTheDocument();
    
    // 验证游戏特色列表
    expect(screen.getByText(/动态的卡牌构筑系统/)).toBeInTheDocument();
    expect(screen.getByText(/四个独特的可玩角色/)).toBeInTheDocument();
  });

  /**
   * 单元测试: 游戏截图区域存在
   * 验证: 需求 5.1
   */
  it('should display game screenshots section', () => {
    render(
      <MemoryRouter>
        <DownloadPage />
      </MemoryRouter>
    );

    // 验证游戏截图标题
    expect(screen.getByText('游戏截图')).toBeInTheDocument();
    
    // 验证截图占位符存在
    expect(screen.getByText('战斗场景')).toBeInTheDocument();
    expect(screen.getByText('卡牌选择')).toBeInTheDocument();
    expect(screen.getByText('遗物收集')).toBeInTheDocument();
    expect(screen.getByText('Boss战斗')).toBeInTheDocument();
  });

  /**
   * 单元测试: Steam购买卡片样式正确
   * 验证: 需求 5.2
   */
  it('should have purchase card with proper styling', () => {
    render(
      <MemoryRouter>
        <DownloadPage />
      </MemoryRouter>
    );

    // 验证Steam购买标题存在
    expect(screen.getByText('Steam 购买')).toBeInTheDocument();
    
    // 验证购买按钮有正确的图标和文本
    const purchaseButton = screen.getByRole('button', { name: /前往 Steam 商店购买/ });
    expect(purchaseButton).toBeInTheDocument();
  });

  /**
   * 单元测试: 完整的Steam URL显示
   * 验证: 需求 5.1
   */
  it('should display complete Steam URL', () => {
    render(
      <MemoryRouter>
        <DownloadPage />
      </MemoryRouter>
    );

    // 验证完整的Steam URL显示在页面上
    const urlText = screen.getByText(new RegExp(STEAM_URL));
    expect(urlText).toBeInTheDocument();
    expect(urlText.textContent).toContain(STEAM_URL);
  });
});
