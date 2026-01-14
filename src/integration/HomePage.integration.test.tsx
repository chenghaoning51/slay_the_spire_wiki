import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { AppRouter } from '../router/AppRouter';
import { videoService } from '../services/VideoService';
import { uploaderService } from '../services/UploaderService';
import { wikiService } from '../services/WikiService';
import { cacheService } from '../services/CacheService';
import type { Video, Uploader } from '../models';
import { CharacterType } from '../models';

/**
 * 集成测试: 主页完整用户流程
 * 测试从主页到各个子页面的完整导航流程
 * 验证: 所有需求
 */

// Helper function to render with router
const renderWithRouter = (initialRoute: string = '/') => {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AppRouter />
    </MemoryRouter>
  );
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

// Mock window.open
const mockWindowOpen = vi.fn();
Object.defineProperty(window, 'open', {
  writable: true,
  value: mockWindowOpen,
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

describe('HomePage Integration Tests', () => {
  // Mock data
  const mockVideos: Video[] = [
    {
      id: 'BV1234567890',
      title: '杀戮尖塔战士攻略',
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
      title: '杀戮尖塔猎手攻略',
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
    mockWindowOpen.mockClear();
    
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
    vi.mocked(wikiService.searchWiki).mockImplementation((query: string) => {
      return `https://sts.huijiwiki.com/wiki/${query}`;
    });
  });

  afterEach(() => {
    cleanup();
  });

  /**
   * 集成测试 1: 从主页搜索到Wiki页面的完整流程
   * 验证: 需求 1.1, 1.2, 1.3, 1.4, 8.2
   * 
   * 测试流程:
   * 1. 用户在主页输入搜索词
   * 2. 点击搜索按钮
   * 3. 系统导航到Wiki页面
   * 4. Wiki页面正确加载并显示内容
   */
  it('Integration Test 1: Complete flow from HomePage search to WikiPage', async () => {
    // 1. 渲染主页
    renderWithRouter('/');

    // 等待主页数据加载完成
    await waitFor(() => {
      expect(screen.queryByText('加载中...')).not.toBeInTheDocument();
    });

    // 2. 验证搜索栏存在
    const searchInput = screen.getByPlaceholderText(/搜索卡牌、遗物、药水、敌人.../);
    expect(searchInput).toBeInTheDocument();

    // 3. 输入搜索词
    const searchTerm = '打击';
    fireEvent.change(searchInput, { target: { value: searchTerm } });

    // 4. 点击搜索按钮
    const searchButton = screen.getByRole('button', { name: /搜索/ });
    fireEvent.click(searchButton);

    // 5. 验证WikiService被调用
    expect(wikiService.searchWiki).toHaveBeenCalledWith(searchTerm);

    // 6. 验证搜索历史被保存
    expect(cacheService.addSearchHistory).toHaveBeenCalledWith(
      expect.objectContaining({
        query: searchTerm,
        wikiUrl: `https://sts.huijiwiki.com/wiki/${searchTerm}`,
      })
    );

    // 7. 等待导航到Wiki页面
    await waitFor(() => {
      expect(screen.getByText(`搜索: ${searchTerm}`)).toBeInTheDocument();
    });

    // 8. 验证Wiki页面元素存在
    expect(screen.getByRole('button', { name: /返回/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /重新加载/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /在新标签页打开/ })).toBeInTheDocument();

    // 9. 验证iframe存在（Wiki内容加载）
    await waitFor(() => {
      const iframe = document.querySelector('iframe[title="灰机Wiki"]');
      expect(iframe).toBeInTheDocument();
      expect(iframe).toHaveAttribute('src', `https://sts.huijiwiki.com/wiki/${searchTerm}`);
    });
  });

  /**
   * 集成测试 2: 从主页点击视频到视频播放的完整流程
   * 验证: 需求 2.1, 2.2, 2.3, 4.3, 8.1
   * 
   * 测试流程:
   * 1. 用户在主页看到热门视频列表
   * 2. 点击某个视频
   * 3. 系统导航到视频播放页面
   * 4. 视频页面正确加载并显示视频
   */
  it('Integration Test 2: Complete flow from HomePage video click to VideoPage', async () => {
    // 1. 渲染主页
    renderWithRouter('/');

    // 2. 等待主页数据加载完成
    await waitFor(() => {
      expect(screen.queryByText('加载中...')).not.toBeInTheDocument();
    });

    // 3. 验证热门视频section存在
    expect(screen.getByText('热门视频')).toBeInTheDocument();

    // 4. 验证视频标题显示
    await waitFor(() => {
      expect(screen.getByText('杀戮尖塔战士攻略')).toBeInTheDocument();
    });

    // 5. 点击视频卡片
    const videoCard = screen.getByText('杀戮尖塔战士攻略').closest('.video-card');
    expect(videoCard).toBeInTheDocument();
    fireEvent.click(videoCard!);

    // 6. 等待导航到视频页面
    await waitFor(() => {
      expect(screen.getByText('杀戮尖塔战士攻略')).toBeInTheDocument();
    });

    // 7. 验证视频页面元素存在
    expect(screen.getByRole('button', { name: /返回/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /重新加载/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /在新标签页打开/ })).toBeInTheDocument();

    // 8. 验证iframe存在（视频内容加载）
    await waitFor(() => {
      const iframe = document.querySelector('iframe[title="杀戮尖塔战士攻略"]');
      expect(iframe).toBeInTheDocument();
      expect(iframe).toHaveAttribute('src', mockVideos[0].url);
    });
  });

  /**
   * 集成测试 3: 从主页点击UP主到个人主页的完整流程
   * 验证: 需求 3.1, 3.2, 8.3
   * 
   * 测试流程:
   * 1. 用户在主页看到推荐UP主列表
   * 2. 点击某个UP主
   * 3. 系统在新标签页打开UP主个人主页
   */
  it('Integration Test 3: Complete flow from HomePage uploader click to new tab', async () => {
    // 1. 渲染主页
    renderWithRouter('/');

    // 2. 等待主页数据加载完成
    await waitFor(() => {
      expect(screen.queryByText('加载中...')).not.toBeInTheDocument();
    });

    // 3. 验证推荐UP主section存在
    expect(screen.getByText('推荐UP主')).toBeInTheDocument();

    // 4. 验证UP主名字显示
    await waitFor(() => {
      const uploaderNames = screen.getAllByText('测试UP主1');
      expect(uploaderNames.length).toBeGreaterThan(0);
    });

    // 5. 点击UP主卡片（使用getAllByText获取所有匹配元素，选择uploader-card中的那个）
    const uploaderNames = screen.getAllByText('测试UP主1');
    const uploaderCard = uploaderNames.find(el => el.closest('.uploader-card'))?.closest('.uploader-card');
    expect(uploaderCard).toBeInTheDocument();
    fireEvent.click(uploaderCard!);

    // 6. 验证window.open被调用，打开新标签页
    await waitFor(() => {
      expect(mockWindowOpen).toHaveBeenCalledWith(mockUploaders[0].url, '_blank');
    });
  });

  /**
   * 集成测试 4: 职业切换和视频加载的完整流程
   * 验证: 需求 4.1, 4.2, 4.4, 4.5
   * 
   * 测试流程:
   * 1. 用户在主页看到四个职业图标
   * 2. 点击某个职业
   * 3. 系统高亮显示该职业
   * 4. 系统加载并显示该职业的攻略视频
   * 5. 用户可以点击职业视频进入播放页面
   */
  it('Integration Test 4: Complete flow of character selection and video loading', async () => {
    // 1. 渲染主页
    renderWithRouter('/');

    // 2. 等待主页数据加载完成
    await waitFor(() => {
      expect(screen.queryByText('加载中...')).not.toBeInTheDocument();
    });

    // 3. 验证职业攻略section存在
    expect(screen.getByText('职业攻略')).toBeInTheDocument();

    // 4. 验证四个职业图标显示
    expect(screen.getByText('战士')).toBeInTheDocument();
    expect(screen.getByText('猎手')).toBeInTheDocument();
    expect(screen.getByText('鸡煲')).toBeInTheDocument();
    expect(screen.getByText('观者')).toBeInTheDocument();

    // 5. 点击战士职业
    const warriorItem = screen.getByText('战士').closest('.character-item');
    expect(warriorItem).toBeInTheDocument();
    fireEvent.click(warriorItem!);

    // 6. 验证VideoService被调用以获取战士攻略视频
    await waitFor(() => {
      expect(videoService.getCharacterVideos).toHaveBeenCalledWith(CharacterType.IRONCLAD, 10);
    });

    // 7. 验证职业被高亮（通过CSS类）
    await waitFor(() => {
      expect(warriorItem).toHaveClass('selected');
    });

    // 8. 验证职业视频标题显示
    await waitFor(() => {
      expect(screen.getByText('战士攻略视频')).toBeInTheDocument();
    });

    // 9. 验证职业视频列表显示
    await waitFor(() => {
      const characterVideosSection = document.querySelector('.character-videos');
      expect(characterVideosSection).toBeInTheDocument();
    });

    // 10. 点击职业视频
    const characterVideoCards = document.querySelectorAll('.character-videos-grid .video-card');
    expect(characterVideoCards.length).toBeGreaterThan(0);
    fireEvent.click(characterVideoCards[0]);

    // 11. 验证导航到视频页面
    await waitFor(() => {
      const iframe = document.querySelector('iframe');
      expect(iframe).toBeInTheDocument();
    });
  });

  /**
   * 集成测试 5: 空输入搜索验证流程
   * 验证: 需求 1.3
   * 
   * 测试流程:
   * 1. 用户在主页输入空白字符
   * 2. 点击搜索按钮
   * 3. 系统拒绝搜索，保持在主页
   */
  it('Integration Test 5: Empty search input validation', async () => {
    // 1. 渲染主页
    renderWithRouter('/');

    // 2. 等待主页数据加载完成
    await waitFor(() => {
      expect(screen.queryByText('加载中...')).not.toBeInTheDocument();
    });

    // 3. 输入空白字符
    const searchInput = screen.getByPlaceholderText(/搜索卡牌、遗物、药水、敌人.../);
    fireEvent.change(searchInput, { target: { value: '   ' } });

    // 4. 点击搜索按钮
    const searchButton = screen.getByRole('button', { name: /搜索/ });
    fireEvent.click(searchButton);

    // 5. 验证WikiService没有被调用
    expect(wikiService.searchWiki).not.toHaveBeenCalled();

    // 6. 验证仍然在主页（通过检查主页特有元素）
    expect(screen.getByText('热门视频')).toBeInTheDocument();
    expect(screen.getByText('推荐UP主')).toBeInTheDocument();
    expect(screen.getByText('职业攻略')).toBeInTheDocument();
  });

  /**
   * 集成测试 6: 缓存使用流程
   * 验证: 需求 2.1, 3.1, 4.1（缓存优化）
   * 
   * 测试流程:
   * 1. 首次加载主页，从API获取数据
   * 2. 数据被缓存
   * 3. 刷新页面，从缓存获取数据
   */
  it('Integration Test 6: Cache usage flow', async () => {
    // 1. 首次渲染主页
    const { unmount } = renderWithRouter('/');

    // 2. 等待数据加载完成
    await waitFor(() => {
      expect(screen.queryByText('加载中...')).not.toBeInTheDocument();
    });

    // 3. 验证API被调用
    expect(videoService.getHotVideos).toHaveBeenCalled();
    expect(uploaderService.getRecommendedUploaders).toHaveBeenCalled();

    // 4. 验证数据被缓存
    expect(cacheService.cacheHotVideos).toHaveBeenCalledWith(mockVideos);
    expect(cacheService.cacheRecommendedUploaders).toHaveBeenCalledWith(mockUploaders);

    // 5. 卸载组件
    unmount();

    // 6. 设置缓存返回数据
    vi.mocked(cacheService.getCachedHotVideos).mockReturnValue(mockVideos);
    vi.mocked(cacheService.getCachedRecommendedUploaders).mockReturnValue(mockUploaders);

    // 7. 重新渲染主页（模拟刷新）
    vi.clearAllMocks();
    renderWithRouter('/');

    // 8. 等待数据加载完成
    await waitFor(() => {
      expect(screen.queryByText('加载中...')).not.toBeInTheDocument();
    });

    // 9. 验证缓存被使用
    expect(cacheService.getCachedHotVideos).toHaveBeenCalled();
    expect(cacheService.getCachedRecommendedUploaders).toHaveBeenCalled();

    // 10. 验证API没有被调用（使用了缓存）
    expect(videoService.getHotVideos).not.toHaveBeenCalled();
    expect(uploaderService.getRecommendedUploaders).not.toHaveBeenCalled();
  });

  /**
   * 集成测试 7: 错误处理和重试流程
   * 验证: 需求 2.4, 3.4, 8.3
   * 
   * 测试流程:
   * 1. API调用失败
   * 2. 显示错误信息
   * 3. 用户点击重试
   * 4. 重新加载数据
   */
  it('Integration Test 7: Error handling and retry flow', async () => {
    // 1. Mock API错误
    vi.mocked(videoService.getHotVideos).mockRejectedValueOnce(new Error('Network Error'));

    // 2. 渲染主页
    renderWithRouter('/');

    // 3. 等待错误状态显示
    await waitFor(() => {
      expect(screen.getByText(/加载热门视频失败/)).toBeInTheDocument();
    });

    // 4. 验证重试按钮存在（在热门视频section中）
    const hotVideosSection = document.querySelector('.hot-videos-section');
    expect(hotVideosSection).toBeInTheDocument();
    const retryButton = hotVideosSection!.querySelector('button');
    expect(retryButton).toBeInTheDocument();
    expect(retryButton).toHaveTextContent(/重\s*试/);

    // 5. Mock API成功响应
    vi.mocked(videoService.getHotVideos).mockResolvedValueOnce(mockVideos);

    // 6. 点击重试按钮
    fireEvent.click(retryButton!);

    // 7. 验证数据重新加载成功
    await waitFor(() => {
      expect(screen.queryByText(/加载热门视频失败/)).not.toBeInTheDocument();
    });

    // 8. 验证视频显示
    await waitFor(() => {
      expect(screen.getByText('杀戮尖塔战士攻略')).toBeInTheDocument();
    });
  });

  /**
   * 集成测试 8: 导航菜单流程
   * 验证: 需求 7.1（导航功能）
   * 
   * 测试流程:
   * 1. 用户在主页
   * 2. 点击导航菜单切换到其他页面
   * 3. 验证页面正确切换
   */
  it('Integration Test 8: Navigation menu flow', async () => {
    // 1. 渲染主页
    renderWithRouter('/');

    // 2. 等待主页加载完成
    await waitFor(() => {
      expect(screen.queryByText('加载中...')).not.toBeInTheDocument();
    });

    // 3. 验证主页元素存在
    expect(screen.getByText('热门视频')).toBeInTheDocument();

    // 4. 点击"游戏机制"菜单
    const mechanicsMenuItem = screen.getByText('游戏机制');
    fireEvent.click(mechanicsMenuItem);

    // 5. 验证导航到游戏机制页面
    await waitFor(() => {
      expect(screen.getByText('游戏机制介绍')).toBeInTheDocument();
    });

    // 6. 点击"主页"菜单返回
    const homeMenuItem = screen.getByText('主页');
    fireEvent.click(homeMenuItem);

    // 7. 验证返回主页
    await waitFor(() => {
      expect(screen.getByText('热门视频')).toBeInTheDocument();
    });
  });
});
