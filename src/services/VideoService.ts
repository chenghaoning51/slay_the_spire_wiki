/**
 * VideoService - 处理视频相关的业务逻辑
 * 需求: 2.1, 2.3, 4.3
 */

import { bilibiliAPI } from './BilibiliAPI';
import type { Video } from '../models';
import { CharacterType } from '../models';

export class VideoService {
  /**
   * 获取热门视频
   * 使用多个关键词搜索，获取更丰富的热门内容
   * @param limit - 返回视频数量限制，默认4个
   * @returns 热门视频列表
   */
  async getHotVideos(limit: number = 4): Promise<Video[]> {
    try {
      // 使用多个热门关键词搜索，获取更多样化的内容
      const keywords = [
        '杀戮尖塔 攻略',
        '杀戮尖塔 教学',
        '杀戮尖塔 通关',
        '杀戮尖塔 build'
      ];
      
      const allVideos: Video[] = [];
      const videoIds = new Set<string>(); // 用于去重
      
      // 从每个关键词搜索中获取视频
      for (const keyword of keywords) {
        try {
          const result = await bilibiliAPI.searchVideos(keyword, 1, 10);
          
          // 添加新视频（去重）
          for (const video of result.videos) {
            if (!videoIds.has(video.id) && allVideos.length < limit * 2) {
              videoIds.add(video.id);
              allVideos.push(video);
            }
          }
          
          if (allVideos.length >= limit * 2) break;
        } catch (error) {
          console.warn(`搜索关键词 "${keyword}" 失败:`, error);
          continue;
        }
      }
      
      // 按播放量排序，取前N个
      const sortedVideos = allVideos
        .sort((a, b) => b.playCount - a.playCount)
        .slice(0, limit);
      
      return sortedVideos;
    } catch (error) {
      console.error('获取热门视频失败:', error);
      throw error;
    }
  }

  /**
   * 获取职业攻略视频（支持分页，大幅增加视频数量）
   * 使用多个关键词搜索，获取更丰富的职业相关内容
   * @param character - 职业类型
   * @param page - 页码（从1开始）
   * @param pageSize - 每页数量，默认20个
   * @returns 职业攻略视频列表和分页信息
   */
  async getCharacterVideos(
    character: CharacterType,
    page: number = 1,
    pageSize: number = 20
  ): Promise<{ videos: Video[]; total: number; hasMore: boolean }> {
    try {
      // 职业名称映射
      const characterNames: Record<CharacterType, string> = {
        [CharacterType.IRONCLAD]: '战士',
        [CharacterType.SILENT]: '猎手',
        [CharacterType.DEFECT]: '鸡煲',
        [CharacterType.WATCHER]: '观者',
      };

      const characterName = characterNames[character];
      
      // 扩展关键词列表，增加更多搜索维度
      const keywords = [
        // 基础关键词
        `杀戮尖塔 ${characterName}`,
        `杀戮尖塔 ${characterName} 攻略`,
        `杀戮尖塔 ${characterName} 教学`,
        `杀戮尖塔 ${characterName} build`,
        `杀戮尖塔 ${characterName} 通关`,
        `杀戮尖塔 ${characterName} 卡组`,
        `杀戮尖塔 ${characterName} 实况`,
        `杀戮尖塔 ${characterName} 解说`,
        // 英文关键词
        `Slay the Spire ${characterName}`,
        `STS ${characterName}`,
        // 变体关键词
        `${characterName} 杀戮尖塔`,
        `${characterName} 攻略 杀戮尖塔`,
        `${characterName} build 杀戮尖塔`,
        // 通用关键词（用于补充）
        '杀戮尖塔 攻略',
        '杀戮尖塔 教学',
        'Slay the Spire guide'
      ];
      
      const allVideos: Video[] = [];
      const videoIds = new Set<string>(); // 用于去重
      
      // 大幅增加获取数量，确保有足够的视频供分页
      const totalNeeded = Math.max(page * pageSize + pageSize * 2, 200); // 至少获取200个视频
      
      console.log(`开始获取 ${characterName} 视频，目标数量: ${totalNeeded}`);
      
      // 从每个关键词搜索中获取视频，增加搜索深度
      for (const keyword of keywords) {
        if (allVideos.length >= totalNeeded) break;
        
        try {
          console.log(`搜索关键词: "${keyword}"`);
          
          // 每个关键词搜索更多页（最多10页）
          for (let searchPage = 1; searchPage <= 10 && allVideos.length < totalNeeded; searchPage++) {
            try {
              const result = await bilibiliAPI.searchVideos(keyword, searchPage, 50); // 每页50个
              console.log(`关键词 "${keyword}" 第${searchPage}页返回 ${result.videos.length} 个视频`);
              
              if (result.videos.length === 0) {
                console.log(`关键词 "${keyword}" 第${searchPage}页无结果，停止搜索此关键词`);
                break;
              }
              
              // 添加新视频（去重）
              let addedCount = 0;
              for (const video of result.videos) {
                if (!videoIds.has(video.id) && allVideos.length < totalNeeded) {
                  // 对于职业特定关键词，验证视频是否真的相关
                  if (this.isVideoRelevant(video, characterName, keyword)) {
                    videoIds.add(video.id);
                    allVideos.push(video);
                    addedCount++;
                  }
                }
              }
              
              console.log(`关键词 "${keyword}" 第${searchPage}页添加了 ${addedCount} 个相关视频`);
              
              // 如果这一页返回的视频少于请求数量，说明没有更多了
              if (result.videos.length < 50) {
                console.log(`关键词 "${keyword}" 第${searchPage}页结果不足，停止搜索此关键词`);
                break;
              }
              
              // 添加延迟避免请求过快
              await new Promise(resolve => setTimeout(resolve, 100));
            } catch (error) {
              console.warn(`搜索关键词 "${keyword}" 第${searchPage}页失败:`, error);
              break;
            }
          }
        } catch (error) {
          console.warn(`搜索关键词 "${keyword}" 失败:`, error);
          continue;
        }
      }
      
      console.log(`总共获取到 ${allVideos.length} 个 ${characterName} 相关视频`);
      
      // 按播放量和发布时间综合排序
      const sortedVideos = allVideos.sort((a, b) => {
        // 综合评分：播放量权重70% + 时间新旧权重30%
        const scoreA = a.playCount * 0.7 + (a.publishTime.getTime() / 1000000) * 0.3;
        const scoreB = b.playCount * 0.7 + (b.publishTime.getTime() / 1000000) * 0.3;
        return scoreB - scoreA;
      });
      
      // 计算分页
      const startIndex = (page - 1) * pageSize;
      const endIndex = startIndex + pageSize;
      const paginatedVideos = sortedVideos.slice(startIndex, endIndex);
      const hasMore = sortedVideos.length > endIndex;
      
      console.log(`返回第${page}页视频 ${paginatedVideos.length} 个，总计 ${sortedVideos.length} 个，还有更多: ${hasMore}`);
      
      return {
        videos: paginatedVideos,
        total: sortedVideos.length,
        hasMore
      };
    } catch (error) {
      console.error(`获取${character}职业攻略视频失败:`, error);
      throw error;
    }
  }

  /**
   * 判断视频是否与职业相关
   */
  private isVideoRelevant(video: Video, characterName: string, keyword: string): boolean {
    const title = video.title.toLowerCase();
    const author = video.author.toLowerCase();
    
    // 如果是通用关键词，需要更严格的验证
    if (keyword.includes('杀戮尖塔 攻略') || keyword.includes('杀戮尖塔 教学')) {
      return title.includes('杀戮尖塔') && (
        title.includes(characterName) || 
        title.includes('战士') || 
        title.includes('猎手') || 
        title.includes('鸡煲') || 
        title.includes('观者')
      );
    }
    
    // 职业特定关键词，相对宽松
    return title.includes('杀戮尖塔') || title.includes('slay the spire') || title.includes('sts');
  }

  /**
   * 生成B站视频URL
   * @param videoId - 视频ID（BV号）
   * @returns B站视频URL
   */
  getVideoUrl(videoId: string): string {
    return `https://www.bilibili.com/video/${videoId}`;
  }
}

// 导出单例实例
export const videoService = new VideoService();
