import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { MechanicsPage } from './MechanicsPage';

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

// Helper function to render with router
const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('MechanicsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  /**
   * 单元测试: 机制分类显示
   * 验证: 需求 6.1
   * 
   * 测试页面显示所有六个机制分类
   */
  it('should display all six mechanic categories', () => {
    renderWithRouter(<MechanicsPage />);

    // 验证页面标题
    expect(screen.getByText('游戏机制介绍')).toBeInTheDocument();

    // 验证所有六个分类都显示
    expect(screen.getByText('卡牌')).toBeInTheDocument();
    expect(screen.getByText('遗物')).toBeInTheDocument();
    expect(screen.getByText('药水')).toBeInTheDocument();
    expect(screen.getByText('敌人')).toBeInTheDocument();
    expect(screen.getByText('能力')).toBeInTheDocument();
    expect(screen.getByText('事件')).toBeInTheDocument();
  });

  /**
   * 单元测试: 分类描述显示
   * 验证: 需求 6.1
   */
  it('should display category descriptions', () => {
    renderWithRouter(<MechanicsPage />);

    // 验证分类描述
    expect(screen.getByText('了解各种卡牌的效果和使用技巧')).toBeInTheDocument();
    expect(screen.getByText('探索强大的遗物及其组合策略')).toBeInTheDocument();
    expect(screen.getByText('掌握药水的使用时机和效果')).toBeInTheDocument();
    expect(screen.getByText('了解敌人的行为模式和应对策略')).toBeInTheDocument();
    expect(screen.getByText('学习各种能力卡的效果和叠加机制')).toBeInTheDocument();
    expect(screen.getByText('探索随机事件的选择和后果')).toBeInTheDocument();
  });

  /**
   * 单元测试: 返回主页按钮存在
   * 验证: 需求 6.2
   */
  it('should display back to home button', () => {
    renderWithRouter(<MechanicsPage />);

    // 验证返回按钮存在
    const backButton = screen.getByRole('button', { name: /返回主页/ });
    expect(backButton).toBeInTheDocument();
  });

  /**
   * 单元测试: 导航功能 - 点击分类显示详情
   * 验证: 需求 6.2
   */
  it('should navigate to detail view when clicking a category', () => {
    renderWithRouter(<MechanicsPage />);

    // 点击"卡牌"分类
    const cardsCategory = screen.getByText('卡牌').closest('.category-card');
    expect(cardsCategory).toBeInTheDocument();
    
    if (cardsCategory) {
      fireEvent.click(cardsCategory);

      // 验证详情页面显示
      expect(screen.getByText('卡牌系统')).toBeInTheDocument();
      expect(screen.getByText(/卡牌是杀戮尖塔的核心机制/)).toBeInTheDocument();
      
      // 验证返回按钮变为"返回分类"
      expect(screen.getByRole('button', { name: /返回分类/ })).toBeInTheDocument();
    }
  });

  /**
   * 单元测试: 导航功能 - 从详情返回分类列表
   * 验证: 需求 6.2
   */
  it('should navigate back to category list from detail view', () => {
    renderWithRouter(<MechanicsPage />);

    // 点击"遗物"分类进入详情
    const relicsCategory = screen.getByText('遗物').closest('.category-card');
    if (relicsCategory) {
      fireEvent.click(relicsCategory);

      // 验证在详情页面
      expect(screen.getByText('遗物系统')).toBeInTheDocument();

      // 点击返回按钮
      const backButton = screen.getByRole('button', { name: /返回分类/ });
      fireEvent.click(backButton);

      // 验证返回到分类列表
      expect(screen.getByText('游戏机制介绍')).toBeInTheDocument();
      expect(screen.getByText('卡牌')).toBeInTheDocument();
      expect(screen.getByText('遗物')).toBeInTheDocument();
    }
  });

  /**
   * 单元测试: 详情页面显示专业术语
   * 验证: 需求 6.3
   */
  it('should display professional terms in detail view', () => {
    renderWithRouter(<MechanicsPage />);

    // 点击"卡牌"分类
    const cardsCategory = screen.getByText('卡牌').closest('.category-card');
    if (cardsCategory) {
      fireEvent.click(cardsCategory);

      // 验证专业术语标题
      expect(screen.getByText('专业术语')).toBeInTheDocument();

      // 验证术语显示
      expect(screen.getByText('攻击牌')).toBeInTheDocument();
      expect(screen.getByText('技能牌')).toBeInTheDocument();
      expect(screen.getByText('能力牌')).toBeInTheDocument();
      expect(screen.getByText('升级')).toBeInTheDocument();
    }
  });

  /**
   * 单元测试: 专业术语定义显示
   * 验证: 需求 6.3
   */
  it('should display term definitions', () => {
    renderWithRouter(<MechanicsPage />);

    // 点击"药水"分类
    const potionsCategory = screen.getByText('药水').closest('.category-card');
    if (potionsCategory) {
      fireEvent.click(potionsCategory);

      // 验证术语定义显示
      expect(screen.getByText(/可携带药水的数量上限/)).toBeInTheDocument();
      expect(screen.getByText(/增加攻击力的药水/)).toBeInTheDocument();
      expect(screen.getByText(/提供大量格挡的药水/)).toBeInTheDocument();
    }
  });

  /**
   * 单元测试: 所有分类都有详细内容
   * 验证: 需求 6.1, 6.2
   */
  it('should have detail content for all categories', () => {
    const categories = ['卡牌', '遗物', '药水', '敌人', '能力', '事件'];
    
    categories.forEach((categoryName) => {
      const { unmount } = renderWithRouter(<MechanicsPage />);

      // 点击分类
      const category = screen.getByText(categoryName).closest('.category-card');
      if (category) {
        fireEvent.click(category);

        // 验证详情内容存在
        const detailCard = document.querySelector('.detail-card');
        expect(detailCard).toBeInTheDocument();

        // 验证专业术语部分存在
        expect(screen.getByText('专业术语')).toBeInTheDocument();
      }

      unmount();
    });
  });

  /**
   * 单元测试: 分类图标显示
   * 验证: 需求 6.1
   */
  it('should display category icons', () => {
    const { container } = renderWithRouter(<MechanicsPage />);

    // 验证图标元素存在
    const icons = container.querySelectorAll('.category-icon');
    expect(icons.length).toBe(6);

    // 验证图标内容（emoji）
    expect(icons[0]).toHaveTextContent('🃏'); // 卡牌
    expect(icons[1]).toHaveTextContent('💎'); // 遗物
    expect(icons[2]).toHaveTextContent('🧪'); // 药水
    expect(icons[3]).toHaveTextContent('👹'); // 敌人
    expect(icons[4]).toHaveTextContent('⚡'); // 能力
    expect(icons[5]).toHaveTextContent('🎲'); // 事件
  });

  /**
   * 单元测试: 响应式布局类存在
   * 验证: 需求 6.1
   */
  it('should have responsive layout classes', () => {
    const { container } = renderWithRouter(<MechanicsPage />);

    // 验证主容器类
    expect(container.querySelector('.mechanics-page')).toBeInTheDocument();
    
    // 验证分类网格类
    expect(container.querySelector('.category-grid')).toBeInTheDocument();
  });
});
