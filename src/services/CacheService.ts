/**
 * CacheService - 处理缓存和数据持久化
 * 基于LocalStorage实现缓存读写、过期机制和搜索历史管理
 * 需求: 所有需求（性能优化）
 */

import type { Video, Uploader, SearchResult } from '../models';

/**
 * 缓存项接口
 */
interface CacheItem<T> {
  data: T;
  timestamp: number;
  expiresIn: number; // 过期时间（毫秒）
}

/**
 * 缓存键枚举
 */
enum CacheKey {
  HOT_VIDEOS = 'cache_hot_videos',
  CHARACTER_VIDEOS = 'cache_character_videos_',
  RECOMMENDED_UPLOADERS = 'cache_recommended_uploaders',
  SEARCH_HISTORY = 'search_history',
}

/**
 * 缓存过期时间常量（毫秒）
 */
const CACHE_EXPIRATION = {
  HOT_VIDEOS: 30 * 60 * 1000,      // 30分钟
  CHARACTER_VIDEOS: 60 * 60 * 1000, // 1小时
  UPLOADERS: 60 * 60 * 1000,        // 1小时
};

/**
 * 搜索历史最大条数
 */
const MAX_SEARCH_HISTORY = 20;

export class CacheService {
  /**
   * 检查LocalStorage是否可用
   */
  private isLocalStorageAvailable(): boolean {
    try {
      const test = '__localStorage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * 设置缓存项
   */
  private setItem<T>(key: string, data: T, expiresIn: number): void {
    if (!this.isLocalStorageAvailable()) {
      console.warn('LocalStorage不可用，跳过缓存');
      return;
    }

    try {
      const cacheItem: CacheItem<T> = {
        data,
        timestamp: Date.now(),
        expiresIn,
      };
      localStorage.setItem(key, JSON.stringify(cacheItem));
    } catch (error) {
      console.error('缓存写入失败:', error);
    }
  }

  /**
   * 获取缓存项
   */
  private getItem<T>(key: string): T | null {
    if (!this.isLocalStorageAvailable()) {
      return null;
    }

    try {
      const item = localStorage.getItem(key);
      if (!item) {
        return null;
      }

      const cacheItem: CacheItem<T> = JSON.parse(item);
      const now = Date.now();
      
      // 检查是否过期
      if (now - cacheItem.timestamp > cacheItem.expiresIn) {
        // 过期，删除缓存
        localStorage.removeItem(key);
        return null;
      }

      return cacheItem.data;
    } catch (error) {
      console.error('缓存读取失败:', error);
      return null;
    }
  }

  /**
   * 删除缓存项
   */
  private removeItem(key: string): void {
    if (!this.isLocalStorageAvailable()) {
      return;
    }

    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error('缓存删除失败:', error);
    }
  }

  /**
   * 缓存热门视频
   */
  cacheHotVideos(videos: Video[]): void {
    this.setItem(CacheKey.HOT_VIDEOS, videos, CACHE_EXPIRATION.HOT_VIDEOS);
  }

  /**
   * 获取缓存的热门视频
   */
  getCachedHotVideos(): Video[] | null {
    return this.getItem<Video[]>(CacheKey.HOT_VIDEOS);
  }

  /**
   * 缓存职业攻略视频
   */
  cacheCharacterVideos(character: string, videos: Video[]): void {
    const key = `${CacheKey.CHARACTER_VIDEOS}${character}`;
    this.setItem(key, videos, CACHE_EXPIRATION.CHARACTER_VIDEOS);
  }

  /**
   * 获取缓存的职业攻略视频
   */
  getCachedCharacterVideos(character: string): Video[] | null {
    const key = `${CacheKey.CHARACTER_VIDEOS}${character}`;
    return this.getItem<Video[]>(key);
  }

  /**
   * 缓存推荐UP主
   */
  cacheRecommendedUploaders(uploaders: Uploader[]): void {
    this.setItem(
      CacheKey.RECOMMENDED_UPLOADERS,
      uploaders,
      CACHE_EXPIRATION.UPLOADERS
    );
  }

  /**
   * 获取缓存的推荐UP主
   */
  getCachedRecommendedUploaders(): Uploader[] | null {
    return this.getItem<Uploader[]>(CacheKey.RECOMMENDED_UPLOADERS);
  }

  /**
   * 添加搜索历史
   */
  addSearchHistory(searchResult: SearchResult): void {
    if (!this.isLocalStorageAvailable()) {
      return;
    }

    try {
      const history = this.getSearchHistory();
      
      // 检查是否已存在相同的搜索词，如果存在则移除旧的
      const filteredHistory = history.filter(
        (item) => item.query !== searchResult.query
      );
      
      // 添加新的搜索记录到开头
      filteredHistory.unshift(searchResult);
      
      // 限制最多20条
      const limitedHistory = filteredHistory.slice(0, MAX_SEARCH_HISTORY);
      
      localStorage.setItem(
        CacheKey.SEARCH_HISTORY,
        JSON.stringify(limitedHistory)
      );
    } catch (error) {
      console.error('添加搜索历史失败:', error);
    }
  }

  /**
   * 获取搜索历史
   */
  getSearchHistory(): SearchResult[] {
    if (!this.isLocalStorageAvailable()) {
      return [];
    }

    try {
      const item = localStorage.getItem(CacheKey.SEARCH_HISTORY);
      if (!item) {
        return [];
      }

      return JSON.parse(item) as SearchResult[];
    } catch (error) {
      console.error('获取搜索历史失败:', error);
      return [];
    }
  }

  /**
   * 清除搜索历史
   */
  clearSearchHistory(): void {
    this.removeItem(CacheKey.SEARCH_HISTORY);
  }

  /**
   * 清除推荐UP主缓存
   */
  clearRecommendedUploadersCache(): void {
    this.removeItem(CacheKey.RECOMMENDED_UPLOADERS);
  }

  /**
   * 清除所有缓存
   */
  clearAllCache(): void {
    if (!this.isLocalStorageAvailable()) {
      return;
    }

    try {
      // 清除所有缓存键
      Object.values(CacheKey).forEach((key) => {
        if (key.includes('_videos_')) {
          // 清除所有职业视频缓存
          const keys = Object.keys(localStorage);
          keys.forEach((k) => {
            if (k.startsWith(CacheKey.CHARACTER_VIDEOS)) {
              localStorage.removeItem(k);
            }
          });
        } else {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.error('清除缓存失败:', error);
    }
  }
}

// 导出单例实例
export const cacheService = new CacheService();
