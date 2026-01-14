/**
 * MechanicsPage 属性测试
 * Feature: slay-the-spire-guide-app, Property 7: 专业术语链接
 * 验证: 需求 6.3
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import * as fc from 'fast-check';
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

// Mock window.open for testing external links
const mockWindowOpen = vi.fn();
Object.defineProperty(window, 'open', {
  writable: true,
  value: mockWindowOpen,
});

// Helper function to render with router
const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('MechanicsPage 属性测试', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockWindowOpen.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Property 7: 专业术语链接', () => {
    /**
     * 属性测试: 对于任何包含专业术语的机制说明文本，系统应当为每个专业术语提供解释或链接到相关资料
     * 
     * 测试策略:
     * 1. 遍历所有机制分类
     * 2. 验证每个分类的详情页面都包含专业术语部分
     * 3. 验证每个专业术语都有定义
     * 4. 验证有Wiki链接的术语可以点击
     */
    it('对于任何机制分类，详情页面应包含专业术语及其解释', () => {
      // 定义所有机制分类
      const categories = [
        { name: '卡牌', id: 'cards' },
        { name: '遗物', id: 'relics' },
        { name: '药水', id: 'potions' },
        { name: '敌人', id: 'enemies' },
        { name: '能力', id: 'powers' },
        { name: '事件', id: 'events' },
      ];

      fc.assert(
        fc.property(
          // 从分类列表中随机选择一个
          fc.constantFrom(...categories),
          (category) => {
            const { container } = renderWithRouter(<MechanicsPage />);

            // 点击分类进入详情页面
            const categoryCard = screen.getByText(category.name).closest('.category-card');
            expect(categoryCard).toBeInTheDocument();
            
            if (categoryCard) {
              fireEvent.click(categoryCard);

              // 验证专业术语标题存在
              expect(screen.getByText('专业术语')).toBeInTheDocument();

              // 验证术语列表存在
              const termsList = container.querySelector('.terms-list');
              expect(termsList).toBeInTheDocument();

              // 验证至少有一个术语项
              const termItems = container.querySelectorAll('.term-item');
              expect(termItems.length).toBeGreaterThan(0);

              // 验证每个术语都有名称和定义
              termItems.forEach((termItem) => {
                const termName = termItem.querySelector('.term-name');
                const termDefinition = termItem.querySelector('.term-definition');
                
                expect(termName).toBeInTheDocument();
                expect(termDefinition).toBeInTheDocument();
                
                // 验证术语名称不为空
                expect(termName?.textContent?.trim()).not.toBe('');
                // 验证定义不为空（包含冒号和定义文本）
                expect(termDefinition?.textContent?.trim()).toContain(':');
              });
            }

            cleanup();
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * 属性测试: 对于任何有Wiki链接的专业术语，点击应打开对应的Wiki页面
     */
    it('对于任何有Wiki链接的专业术语，点击应打开Wiki页面', () => {
      // 定义包含Wiki链接的分类
      const categoriesWithLinks = [
        { name: '卡牌', id: 'cards' },
        { name: '遗物', id: 'relics' },
        { name: '药水', id: 'potions' },
        { name: '敌人', id: 'enemies' },
        { name: '能力', id: 'powers' },
        { name: '事件', id: 'events' },
      ];

      fc.assert(
        fc.property(
          fc.constantFrom(...categoriesWithLinks),
          (category) => {
            const { container } = renderWithRouter(<MechanicsPage />);

            // 点击分类进入详情页面
            const categoryCard = screen.getByText(category.name).closest('.category-card');
            if (categoryCard) {
              fireEvent.click(categoryCard);

              // 查找所有可点击的术语（有clickable类的）
              const clickableTerms = container.querySelectorAll('.term-name.clickable');
              
              if (clickableTerms.length > 0) {
                // 点击第一个可点击的术语
                const firstClickableTerm = clickableTerms[0] as HTMLElement;
                fireEvent.click(firstClickableTerm);

                // 验证window.open被调用
                expect(mockWindowOpen).toHaveBeenCalled();
                
                // 验证打开的URL是Wiki链接
                const calledUrl = mockWindowOpen.mock.calls[0][0];
                expect(calledUrl).toContain('https://sts.huijiwiki.com/wiki/');
                
                // 验证在新标签页打开
                expect(mockWindowOpen.mock.calls[0][1]).toBe('_blank');
              }
            }

            cleanup();
            mockWindowOpen.mockClear();
          }
        ),
        { numRuns: 50 }
      );
    }, 10000);

    /**
     * 属性测试: 对于任何机制分类，专业术语数量应大于0
     */
    it('对于任何机制分类，应至少包含一个专业术语', () => {
      const categories = ['卡牌', '遗物', '药水', '敌人', '能力', '事件'];

      fc.assert(
        fc.property(
          fc.constantFrom(...categories),
          (categoryName) => {
            const { container } = renderWithRouter(<MechanicsPage />);

            // 点击分类
            const categoryCard = screen.getByText(categoryName).closest('.category-card');
            if (categoryCard) {
              fireEvent.click(categoryCard);

              // 验证术语列表存在且不为空
              const termItems = container.querySelectorAll('.term-item');
              expect(termItems.length).toBeGreaterThan(0);
            }

            cleanup();
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * 属性测试: 对于任何专业术语，定义文本应该是有意义的（非空且包含中文）
     */
    it('对于任何专业术语，定义应该是有意义的文本', () => {
      const categories = ['卡牌', '遗物', '药水', '敌人', '能力', '事件'];

      fc.assert(
        fc.property(
          fc.constantFrom(...categories),
          (categoryName) => {
            const { container } = renderWithRouter(<MechanicsPage />);

            // 点击分类
            const categoryCard = screen.getByText(categoryName).closest('.category-card');
            if (categoryCard) {
              fireEvent.click(categoryCard);

              // 获取所有术语定义
              const termDefinitions = container.querySelectorAll('.term-definition');
              
              termDefinitions.forEach((definition) => {
                const text = definition.textContent || '';
                
                // 验证定义不为空
                expect(text.trim()).not.toBe('');
                
                // 验证定义包含冒号（格式: ": 定义内容"）
                expect(text).toContain(':');
                
                // 验证冒号后有内容
                const parts = text.split(':');
                expect(parts.length).toBeGreaterThan(1);
                expect(parts[1].trim()).not.toBe('');
                
                // 验证定义包含中文字符（至少2个）
                const chineseChars = text.match(/[\u4e00-\u9fa5]/g);
                expect(chineseChars).not.toBeNull();
                expect(chineseChars!.length).toBeGreaterThanOrEqual(2);
              });
            }

            cleanup();
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * 属性测试: 对于任何有Wiki链接的术语，链接格式应正确
     */
    it('对于任何有Wiki链接的术语，链接应符合灰机Wiki URL格式', () => {
      const categories = ['卡牌', '遗物', '药水', '敌人', '能力', '事件'];

      fc.assert(
        fc.property(
          fc.constantFrom(...categories),
          (categoryName) => {
            const { container } = renderWithRouter(<MechanicsPage />);

            // 点击分类
            const categoryCard = screen.getByText(categoryName).closest('.category-card');
            if (categoryCard) {
              fireEvent.click(categoryCard);

              // 查找所有可点击的术语
              const clickableTerms = container.querySelectorAll('.term-name.clickable');
              
              clickableTerms.forEach((term) => {
                // 点击术语
                fireEvent.click(term as HTMLElement);
                
                if (mockWindowOpen.mock.calls.length > 0) {
                  const lastCall = mockWindowOpen.mock.calls[mockWindowOpen.mock.calls.length - 1];
                  const url = lastCall[0];
                  
                  // 验证URL格式
                  expect(url).toMatch(/^https:\/\/sts\.huijiwiki\.com\/wiki\/.+/);
                }
              });
            }

            cleanup();
            mockWindowOpen.mockClear();
          }
        ),
        { numRuns: 50 }
      );
    }, 10000);

    /**
     * 属性测试: 对于任何机制分类，术语应该与分类主题相关
     */
    it('对于任何机制分类，专业术语应与分类主题相关', () => {
      // 定义分类及其相关关键词
      const categoryKeywords: Record<string, string[]> = {
        '卡牌': ['牌', '卡', '攻击', '技能', '能力', '升级'],
        '遗物': ['遗物', '效果', '协同'],
        '药水': ['药水', '槽位', '力量', '格挡'],
        '敌人': ['敌人', '意图', '精英', 'Boss', '状态'],
        '能力': ['能力', '力量', '敏捷', '虚弱', '易伤'],
        '事件': ['事件', '房间', '神龛', '商店', '休息'],
      };

      fc.assert(
        fc.property(
          fc.constantFrom(...Object.keys(categoryKeywords)),
          (categoryName) => {
            const { container } = renderWithRouter(<MechanicsPage />);

            // 点击分类
            const categoryCard = screen.getByText(categoryName).closest('.category-card');
            if (categoryCard) {
              fireEvent.click(categoryCard);

              // 获取所有术语名称和定义
              const termItems = container.querySelectorAll('.term-item');
              const keywords = categoryKeywords[categoryName];
              
              // 验证至少有一个术语包含相关关键词
              let hasRelatedTerm = false;
              termItems.forEach((item) => {
                const text = item.textContent || '';
                const hasKeyword = keywords.some(keyword => text.includes(keyword));
                if (hasKeyword) {
                  hasRelatedTerm = true;
                }
              });
              
              expect(hasRelatedTerm).toBe(true);
            }

            cleanup();
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * 属性测试: 对于任何术语，点击提示文本应该存在（如果有Wiki链接）
     */
    it('对于任何有Wiki链接的术语，应显示点击提示', () => {
      const categories = ['卡牌', '遗物', '药水', '敌人', '能力', '事件'];

      fc.assert(
        fc.property(
          fc.constantFrom(...categories),
          (categoryName) => {
            const { container } = renderWithRouter(<MechanicsPage />);

            // 点击分类
            const categoryCard = screen.getByText(categoryName).closest('.category-card');
            if (categoryCard) {
              fireEvent.click(categoryCard);

              // 查找所有可点击的术语
              const clickableTerms = container.querySelectorAll('.term-name.clickable');
              
              if (clickableTerms.length > 0) {
                // 验证每个可点击术语都有提示文本
                const termLinks = container.querySelectorAll('.term-link');
                expect(termLinks.length).toBeGreaterThan(0);
                
                // 验证提示文本内容
                termLinks.forEach((link) => {
                  expect(link.textContent).toContain('点击查看详情');
                });
              }
            }

            cleanup();
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
