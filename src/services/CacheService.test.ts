/**
 * CacheService 单元测试
 * 测试缓存写入和读取、缓存过期、搜索历史限制
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { cacheService } from './CacheService';
import type { Video, Uploader, SearchResult } from '../models';
import { CharacterType } from '../models';

describe('CacheService', () => {
  // 清除所有缓存和模拟
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('热门视频缓存', () => {
    it('应该能够缓存和读取热门视频', () => {
      const mockVideos: Video[] = [
        {
          id: 'BV1234567890',
          title: '测试视频1',
          cover: 'https://example.com/cover1.jpg',
          author: '测试UP主',
          authorId: '12345',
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
          authorId: '67890',
          duration: 800,
          playCount: 20000,
          publishTime: new Date(),
          url: 'https://www.bilibili.com/video/BV0987654321',
        },
      ];

      // 缓存视频
      cacheService.cacheHotVideos(mockVideos);

      // 读取缓存
      const cachedVideos = cacheService.getCachedHotVideos();

      expect(cachedVideos).not.toBeNull();
      expect(cachedVideos).toHaveLength(2);
      expect(cachedVideos![0].id).toBe('BV1234567890');
      expect(cachedVideos![1].id).toBe('BV0987654321');
    });

    it('应该在缓存过期后返回null', () => {
      const mockVideos: Video[] = [
        {
          id: 'BV1234567890',
          title: '测试视频',
          cover: 'https://example.com/cover.jpg',
          author: '测试UP主',
          authorId: '12345',
          duration: 600,
          playCount: 10000,
          publishTime: new Date(),
          url: 'https://www.bilibili.com/video/BV1234567890',
        },
      ];

      // 缓存视频
      cacheService.cacheHotVideos(mockVideos);

      // 模拟时间前进31分钟（超过30分钟的过期时间）
      const now = Date.now();
      vi.spyOn(Date, 'now').mockReturnValue(now + 31 * 60 * 1000);

      // 读取缓存应该返回null
      const cachedVideos = cacheService.getCachedHotVideos();
      expect(cachedVideos).toBeNull();
    });
  });

  describe('职业视频缓存', () => {
    it('应该能够缓存和读取职业攻略视频', () => {
      const mockVideos: Video[] = [
        {
          id: 'BV1111111111',
          title: '战士攻略',
          cover: 'https://example.com/cover.jpg',
          author: '测试UP主',
          authorId: '12345',
          duration: 600,
          playCount: 10000,
          publishTime: new Date(),
          url: 'https://www.bilibili.com/video/BV1111111111',
        },
      ];

      // 缓存战士职业视频
      cacheService.cacheCharacterVideos(CharacterType.IRONCLAD, mockVideos);

      // 读取缓存
      const cachedVideos = cacheService.getCachedCharacterVideos(
        CharacterType.IRONCLAD
      );

      expect(cachedVideos).not.toBeNull();
      expect(cachedVideos).toHaveLength(1);
      expect(cachedVideos![0].title).toBe('战士攻略');
    });

    it('应该为不同职业分别缓存', () => {
      const ironCladVideos: Video[] = [
        {
          id: 'BV1111111111',
          title: '战士攻略',
          cover: 'https://example.com/cover1.jpg',
          author: '测试UP主',
          authorId: '12345',
          duration: 600,
          playCount: 10000,
          publishTime: new Date(),
          url: 'https://www.bilibili.com/video/BV1111111111',
        },
      ];

      const silentVideos: Video[] = [
        {
          id: 'BV2222222222',
          title: '猎手攻略',
          cover: 'https://example.com/cover2.jpg',
          author: '测试UP主',
          authorId: '12345',
          duration: 600,
          playCount: 10000,
          publishTime: new Date(),
          url: 'https://www.bilibili.com/video/BV2222222222',
        },
      ];

      // 缓存不同职业的视频
      cacheService.cacheCharacterVideos(CharacterType.IRONCLAD, ironCladVideos);
      cacheService.cacheCharacterVideos(CharacterType.SILENT, silentVideos);

      // 读取缓存
      const cachedIronClad = cacheService.getCachedCharacterVideos(
        CharacterType.IRONCLAD
      );
      const cachedSilent = cacheService.getCachedCharacterVideos(
        CharacterType.SILENT
      );

      expect(cachedIronClad![0].title).toBe('战士攻略');
      expect(cachedSilent![0].title).toBe('猎手攻略');
    });
  });

  describe('UP主缓存', () => {
    it('应该能够缓存和读取推荐UP主', () => {
      const mockUploaders: Uploader[] = [
        {
          id: '12345',
          name: '测试UP主1',
          avatar: 'https://example.com/avatar1.jpg',
          followerCount: 10000,
          description: '测试简介1',
          url: 'https://space.bilibili.com/12345',
        },
        {
          id: '67890',
          name: '测试UP主2',
          avatar: 'https://example.com/avatar2.jpg',
          followerCount: 20000,
          description: '测试简介2',
          url: 'https://space.bilibili.com/67890',
        },
      ];

      // 缓存UP主
      cacheService.cacheRecommendedUploaders(mockUploaders);

      // 读取缓存
      const cachedUploaders = cacheService.getCachedRecommendedUploaders();

      expect(cachedUploaders).not.toBeNull();
      expect(cachedUploaders).toHaveLength(2);
      expect(cachedUploaders![0].name).toBe('测试UP主1');
      expect(cachedUploaders![1].name).toBe('测试UP主2');
    });
  });

  describe('搜索历史管理', () => {
    it('应该能够添加和读取搜索历史', () => {
      const searchResult: SearchResult = {
        query: '卡牌',
        wikiUrl: 'https://sts.huijiwiki.com/wiki/卡牌',
        timestamp: new Date(),
      };

      // 添加搜索历史
      cacheService.addSearchHistory(searchResult);

      // 读取搜索历史
      const history = cacheService.getSearchHistory();

      expect(history).toHaveLength(1);
      expect(history[0].query).toBe('卡牌');
    });

    it('应该限制搜索历史最多20条', () => {
      // 添加21条搜索历史
      for (let i = 0; i < 21; i++) {
        const searchResult: SearchResult = {
          query: `搜索词${i}`,
          wikiUrl: `https://sts.huijiwiki.com/wiki/搜索词${i}`,
          timestamp: new Date(),
        };
        cacheService.addSearchHistory(searchResult);
      }

      // 读取搜索历史
      const history = cacheService.getSearchHistory();

      // 应该只保留最新的20条
      expect(history).toHaveLength(20);
      expect(history[0].query).toBe('搜索词20'); // 最新的
      expect(history[19].query).toBe('搜索词1'); // 最旧的（搜索词0被移除）
    });

    it('应该去重相同的搜索词并将其移到最前面', () => {
      // 添加三条搜索历史
      cacheService.addSearchHistory({
        query: '卡牌',
        wikiUrl: 'https://sts.huijiwiki.com/wiki/卡牌',
        timestamp: new Date(),
      });

      cacheService.addSearchHistory({
        query: '遗物',
        wikiUrl: 'https://sts.huijiwiki.com/wiki/遗物',
        timestamp: new Date(),
      });

      cacheService.addSearchHistory({
        query: '药水',
        wikiUrl: 'https://sts.huijiwiki.com/wiki/药水',
        timestamp: new Date(),
      });

      // 再次搜索"卡牌"
      cacheService.addSearchHistory({
        query: '卡牌',
        wikiUrl: 'https://sts.huijiwiki.com/wiki/卡牌',
        timestamp: new Date(),
      });

      // 读取搜索历史
      const history = cacheService.getSearchHistory();

      // 应该只有3条，且"卡牌"在最前面
      expect(history).toHaveLength(3);
      expect(history[0].query).toBe('卡牌');
      expect(history[1].query).toBe('药水');
      expect(history[2].query).toBe('遗物');
    });

    it('应该能够清除搜索历史', () => {
      // 添加搜索历史
      cacheService.addSearchHistory({
        query: '卡牌',
        wikiUrl: 'https://sts.huijiwiki.com/wiki/卡牌',
        timestamp: new Date(),
      });

      // 清除搜索历史
      cacheService.clearSearchHistory();

      // 读取搜索历史应该为空
      const history = cacheService.getSearchHistory();
      expect(history).toHaveLength(0);
    });
  });

  describe('清除缓存', () => {
    it('应该能够清除所有缓存', () => {
      // 添加各种缓存
      const mockVideos: Video[] = [
        {
          id: 'BV1234567890',
          title: '测试视频',
          cover: 'https://example.com/cover.jpg',
          author: '测试UP主',
          authorId: '12345',
          duration: 600,
          playCount: 10000,
          publishTime: new Date(),
          url: 'https://www.bilibili.com/video/BV1234567890',
        },
      ];

      const mockUploaders: Uploader[] = [
        {
          id: '12345',
          name: '测试UP主',
          avatar: 'https://example.com/avatar.jpg',
          followerCount: 10000,
          description: '测试简介',
          url: 'https://space.bilibili.com/12345',
        },
      ];

      cacheService.cacheHotVideos(mockVideos);
      cacheService.cacheCharacterVideos(CharacterType.IRONCLAD, mockVideos);
      cacheService.cacheRecommendedUploaders(mockUploaders);
      cacheService.addSearchHistory({
        query: '卡牌',
        wikiUrl: 'https://sts.huijiwiki.com/wiki/卡牌',
        timestamp: new Date(),
      });

      // 清除所有缓存
      cacheService.clearAllCache();

      // 验证所有缓存都被清除
      expect(cacheService.getCachedHotVideos()).toBeNull();
      expect(
        cacheService.getCachedCharacterVideos(CharacterType.IRONCLAD)
      ).toBeNull();
      expect(cacheService.getCachedRecommendedUploaders()).toBeNull();
      expect(cacheService.getSearchHistory()).toHaveLength(0);
    });
  });
});
