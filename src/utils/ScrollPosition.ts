/**
 * 页面滚动位置管理工具
 * 用于记忆和恢复页面滚动位置
 */

interface ScrollPosition {
  x: number;
  y: number;
  timestamp: number;
}

class ScrollPositionManager {
  private positions = new Map<string, ScrollPosition>();
  private readonly STORAGE_KEY = 'scroll_positions';
  private readonly MAX_AGE = 30 * 60 * 1000; // 30分钟过期

  /**
   * 保存当前页面的滚动位置
   */
  savePosition(key: string = 'home'): void {
    const position: ScrollPosition = {
      x: window.scrollX || window.pageXOffset,
      y: window.scrollY || window.pageYOffset,
      timestamp: Date.now()
    };

    this.positions.set(key, position);
    
    // 同时保存到localStorage
    try {
      const allPositions = Object.fromEntries(this.positions);
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(allPositions));
    } catch (error) {
      console.warn('保存滚动位置失败:', error);
    }

    console.log(`保存滚动位置 ${key}:`, position);
  }

  /**
   * 恢复页面的滚动位置
   */
  restorePosition(key: string = 'home', delay: number = 100): void {
    // 先从内存中获取
    let position = this.positions.get(key);

    // 如果内存中没有，尝试从localStorage获取
    if (!position) {
      try {
        const stored = localStorage.getItem(this.STORAGE_KEY);
        if (stored) {
          const allPositions = JSON.parse(stored);
          if (allPositions[key]) {
            position = allPositions[key];
            this.positions.set(key, position);
          }
        }
      } catch (error) {
        console.warn('读取滚动位置失败:', error);
      }
    }

    if (!position) {
      console.log(`没有找到滚动位置 ${key}`);
      return;
    }

    // 检查是否过期
    if (Date.now() - position.timestamp > this.MAX_AGE) {
      console.log(`滚动位置 ${key} 已过期`);
      this.positions.delete(key);
      return;
    }

    // 延迟恢复，确保页面内容已加载
    setTimeout(() => {
      window.scrollTo({
        left: position.x,
        top: position.y,
        behavior: 'smooth'
      });
      console.log(`恢复滚动位置 ${key}:`, position);
    }, delay);
  }

  /**
   * 清除指定的滚动位置
   */
  clearPosition(key: string): void {
    this.positions.delete(key);
    
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const allPositions = JSON.parse(stored);
        delete allPositions[key];
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(allPositions));
      }
    } catch (error) {
      console.warn('清除滚动位置失败:', error);
    }
  }

  /**
   * 清除所有滚动位置
   */
  clearAllPositions(): void {
    this.positions.clear();
    
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (error) {
      console.warn('清除所有滚动位置失败:', error);
    }
  }

  /**
   * 自动保存滚动位置（在页面卸载前）
   */
  setupAutoSave(key: string = 'home'): (() => void) {
    const saveCurrentPosition = () => this.savePosition(key);

    // 页面卸载前保存
    window.addEventListener('beforeunload', saveCurrentPosition);
    
    // 页面隐藏时保存（用户切换标签页等）
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        saveCurrentPosition();
      }
    });

    // 定期保存（每30秒）
    const intervalId = setInterval(saveCurrentPosition, 30000);

    // 返回清理函数
    return () => {
      window.removeEventListener('beforeunload', saveCurrentPosition);
      document.removeEventListener('visibilitychange', saveCurrentPosition);
      clearInterval(intervalId);
    };
  }
}

// 导出单例
export const scrollPositionManager = new ScrollPositionManager();

// 便捷函数
export const saveScrollPosition = (key?: string) => scrollPositionManager.savePosition(key);
export const restoreScrollPosition = (key?: string, delay?: number) => scrollPositionManager.restorePosition(key, delay);
export const clearScrollPosition = (key: string) => scrollPositionManager.clearPosition(key);