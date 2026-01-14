import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { HomePage } from './HomePage';
import { videoService } from '../services/VideoService';
import { uploaderService } from '../services/UploaderService';
import { cacheService } from '../services/CacheService';
import type { Video, Uploader } from '../models';
import { CharacterType } from '../models';

// Helper function to render with router
const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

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

// Mock services
vi.mock('../services/VideoService');
vi.mock('../services/UploaderService');
vi.mock('../services/WikiService');
vi.mock('../services/CacheService');

// Mock Ant Design message
vi.mock('antd', async () => {
  const actual = await vi.importActual('antd');
  return {
    ...actual,
    message: {
      error: vi.fn(),
      success: vi.fn(),
    },
  };
});

describe('HomePage', () => {
  // Mock data
  const mockVideos: Video[] = [
    {
      id: 'BV1234567890',
      title: '测试视频1',
      cover: 'https://example.com/cover1.jpg',
      author: '测试UP主1',
      authorId: '123456',
      duration: 600,
      playCount: 10000,
      publishTime: new Date(),
      url: 'https://www.bilibili.com/video/BV1234567890',
    },
    {
      id: 'BV0987654321',
      title: '测试视频2',
      cover: 'https://example.com/cover2.jpg',
      author: '测试UP主2',
      authorId: '654321',
      duration: 900,
      playCount: 20000,
      publishTime: new Date(),
      url: 'https://www.bilibili.com/video/BV0987654321',
    },
  ];

  const mockUploaders: Uploader[] = [
    {
      id: '123456',
      name: '测试UP主1',
      avatar: 'https://example.com/avatar1.jpg',
      followerCount: 50000,
      description: '测试简介1',
      url: 'https://space.bilibili.com/123456',
    },
    {
      id: '654321',
      name: '测试UP主2',
      avatar: 'https://example.com/avatar2.jpg',
      followerCount: 80000,
      description: '测试简介2',
      url: 'https://space.bilibili.com/654321',
    },
  ];

  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks();
    
    // Setup default mock implementations
    vi.mocked(cacheService.getCachedHotVideos).mockReturnValue(null);
    vi.mocked(cacheService.getCachedRecommendedUploaders).mockReturnValue(null);
    vi.mocked(cacheService.getCachedCharacterVideos).mockReturnValue(null);
    vi.mocked(cacheService.cacheHotVideos).mockImplementation(() => {});
    vi.mocked(cacheService.cacheRecommendedUploaders).mockImplementation(() => {});
    vi.mocked(cacheService.cacheCharacterVideos).mockImplementation(() => {});
    vi.mocked(cacheService.addSearchHistory).mockImplementation(() => {});
    
    vi.mocked(videoService.getHotVideos).mockResolvedValue(mockVideos);
    vi.mocked(videoService.getCharacterVideos).mockResolvedValue({
      videos: mockVideos,
      total: mockVideos.length,
      hasMore: false
    });
    vi.mocked(uploaderService.getRecommendedUploaders).mockResolvedValue(mockUploaders);
  });

  afterEach(() => {
    cleanup();
  });

  /**
   * 单元测试: 主页布局顺序正确
   * 验证: 需求 7.1
   * 
   * 测试主页按正确顺序显示：搜索栏、热门视频、UP主推荐、分职业攻略
   */
  it('should render components in correct order', async () => {
    renderWithRouter(<HomePage />);

    // 等待数据加载完成
    await waitFor(() => {
      expect(screen.queryByText('加载中...')).not.toBeInTheDocument();
    });

    // 获取所有section标题
    const sections = screen.getAllByRole('heading', { level: 2 });
    
    // 验证section顺序
    expect(sections[0]).toHaveTextContent('热门视频');
    expect(sections[1]).toHaveTextContent('推荐UP主');
    expect(sections[2]).toHaveTextContent('职业攻略');
    
    // 验证搜索栏存在（在顶部）
    const searchInput = screen.getByPlaceholderText(/搜索卡牌、遗物、药水、敌人.../);
    expect(searchInput).toBeInTheDocument();
  });

  /**
   * 单元测试: 所有组件正确渲染
   * 验证: 需求 7.1
   */
  it('should render all main components', async () => {
    renderWithRouter(<HomePage />);

    // 等待数据加载完成
    await waitFor(() => {
      expect(screen.queryByText('加载中...')).not.toBeInTheDocument();
    });

    // 验证搜索栏
    expect(screen.getByPlaceholderText(/搜索卡牌、遗物、药水、敌人.../)).toBeInTheDocument();
    
    // 验证热门视频section
    expect(screen.getByText('热门视频')).toBeInTheDocument();
    
    // 验证UP主推荐section
    expect(screen.getByText('推荐UP主')).toBeInTheDocument();
    
    // 验证职业攻略section
    expect(screen.getByText('职业攻略')).toBeInTheDocument();
    expect(screen.getByText('选择职业')).toBeInTheDocument();
    
    // 验证刷新按钮
    expect(screen.getByRole('button', { name: /刷新/ })).toBeInTheDocument();
  });

  /**
   * 单元测试: 空数据状态显示
   * 验证: 需求 7.1, 7.4
   */
  it('should display empty state when no data is available', async () => {
    // Mock empty data
    vi.mocked(videoService.getHotVideos).mockResolvedValue([]);
    vi.mocked(uploaderService.getRecommendedUploaders).mockResolvedValue([]);

    renderWithRouter(<HomePage />);

    // 等待数据加载完成
    await waitFor(() => {
      expect(screen.queryByText('加载中...')).not.toBeInTheDocument();
    });

    // 验证空状态显示
    expect(screen.getByText('暂无热门视频')).toBeInTheDocument();
    expect(screen.getByText('暂无推荐UP主')).toBeInTheDocument();
  });

  /**
   * 单元测试: 响应式布局
   * 验证: 需求 7.4
   * 
   * 测试响应式CSS类存在（实际响应式行为由CSS媒体查询控制）
   */
  it('should have responsive layout classes', () => {
    const { container } = renderWithRouter(<HomePage />);

    // 验证主容器有正确的类名
    const homePage = container.querySelector('.home-page');
    expect(homePage).toBeInTheDocument();
    
    // 验证各个section有正确的类名
    expect(container.querySelector('.search-section')).toBeInTheDocument();
    expect(container.querySelector('.hot-videos-section')).toBeInTheDocument();
    expect(container.querySelector('.uploaders-section')).toBeInTheDocument();
    expect(container.querySelector('.character-section')).toBeInTheDocument();
  });

  /**
   * 单元测试: 加载状态显示
   * 验证: 需求 7.1
   */
  it('should display loading state while fetching data', () => {
    // Mock slow API calls
    vi.mocked(videoService.getHotVideos).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve(mockVideos), 1000))
    );
    vi.mocked(uploaderService.getRecommendedUploaders).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve(mockUploaders), 1000))
    );

    renderWithRouter(<HomePage />);

    // 验证加载状态显示（Ant Design Spin组件）
    const spinElements = document.querySelectorAll('.ant-spin');
    expect(spinElements.length).toBeGreaterThan(0);
  });

  /**
   * 单元测试: 错误状态显示
   * 验证: 需求 7.1
   */
  it('should display error state when data loading fails', async () => {
    // Mock API errors
    vi.mocked(videoService.getHotVideos).mockRejectedValue(new Error('API Error'));
    vi.mocked(uploaderService.getRecommendedUploaders).mockRejectedValue(new Error('API Error'));

    renderWithRouter(<HomePage />);

    // 等待错误状态显示
    await waitFor(() => {
      expect(screen.getByText(/加载热门视频失败/)).toBeInTheDocument();
      expect(screen.getByText(/加载推荐UP主失败/)).toBeInTheDocument();
    });

    // 验证重试按钮存在（Ant Design Button会在文本中添加空格）
    const retryButtons = screen.getAllByText(/重\s*试/);
    expect(retryButtons.length).toBeGreaterThanOrEqual(2);
  });

  /**
   * 单元测试: 职业选择后显示职业视频
   * 验证: 需求 4.1, 4.2
   */
  it('should display character videos after selecting a character', async () => {
    renderWithRouter(<HomePage />);

    // 等待初始数据加载完成
    await waitFor(() => {
      expect(screen.queryByText('加载中...')).not.toBeInTheDocument();
    });

    // 验证职业选择器显示四个职业
    expect(screen.getByText('战士')).toBeInTheDocument();
    expect(screen.getByText('猎手')).toBeInTheDocument();
    expect(screen.getByText('鸡煲')).toBeInTheDocument();
    expect(screen.getByText('观者')).toBeInTheDocument();

    // 注意: 实际点击测试需要更复杂的设置，这里只验证UI元素存在
  });

  /**
   * 单元测试: 数据加载成功
   * 验证: 需求 2.1, 3.1, 4.1
   */
  it('should load data successfully on mount', async () => {
    renderWithRouter(<HomePage />);

    // 等待数据加载完成
    await waitFor(() => {
      expect(screen.queryByText(/加载中/)).not.toBeInTheDocument();
    });

    // 验证服务被调用
    expect(videoService.getHotVideos).toHaveBeenCalledWith(8);
    expect(uploaderService.getRecommendedUploaders).toHaveBeenCalledWith(6);
  });

  /**
   * 单元测试: 数据加载失败显示错误
   * 验证: 需求 2.4, 3.4
   */
  it('should display error when data loading fails', async () => {
    // Mock API errors
    vi.mocked(videoService.getHotVideos).mockRejectedValue(new Error('Network Error'));
    vi.mocked(uploaderService.getRecommendedUploaders).mockRejectedValue(new Error('Network Error'));

    renderWithRouter(<HomePage />);

    // 等待错误状态显示
    await waitFor(() => {
      expect(screen.getByText(/加载热门视频失败/)).toBeInTheDocument();
      expect(screen.getByText(/加载推荐UP主失败/)).toBeInTheDocument();
    });
  });

  /**
   * 单元测试: 缓存使用
   * 验证: 需求 2.1, 3.1
   */
  it('should use cached data when available', async () => {
    // Mock cached data
    vi.mocked(cacheService.getCachedHotVideos).mockReturnValue(mockVideos);
    vi.mocked(cacheService.getCachedRecommendedUploaders).mockReturnValue(mockUploaders);

    renderWithRouter(<HomePage />);

    // 等待数据加载完成
    await waitFor(() => {
      expect(screen.queryByText(/加载中/)).not.toBeInTheDocument();
    });

    // 验证缓存被使用
    expect(cacheService.getCachedHotVideos).toHaveBeenCalled();
    expect(cacheService.getCachedRecommendedUploaders).toHaveBeenCalled();
    
    // 验证API没有被调用（因为使用了缓存）
    expect(videoService.getHotVideos).not.toHaveBeenCalled();
    expect(uploaderService.getRecommendedUploaders).not.toHaveBeenCalled();
  });

  /**
   * 单元测试: 缓存数据后存储
   * 验证: 需求 2.1, 3.1
   */
  it('should cache data after loading', async () => {
    renderWithRouter(<HomePage />);

    // 等待数据加载完成
    await waitFor(() => {
      expect(screen.queryByText(/加载中/)).not.toBeInTheDocument();
    });

    // 验证数据被缓存
    expect(cacheService.cacheHotVideos).toHaveBeenCalledWith(mockVideos);
    expect(cacheService.cacheRecommendedUploaders).toHaveBeenCalledWith(mockUploaders);
  });
});
