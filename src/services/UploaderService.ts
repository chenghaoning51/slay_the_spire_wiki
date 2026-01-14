/**
 * UploaderService - 处理UP主推荐相关逻辑
 * 完全基于B站API搜索结果，动态发现杀戮尖塔UP主
 * 需求: 3.1, 3.2
 */

import { bilibiliAPI } from './BilibiliAPI';
import type { Uploader } from '../models';

export class UploaderService {
  /**
   * 获取推荐UP主
   * 通过搜索杀戮尖塔相关视频，动态发现活跃的UP主
   * @param limit - 返回UP主数量限制，默认6个
   * @returns 推荐UP主列表
   */
  async getRecommendedUploaders(limit: number = 6): Promise<Uploader[]> {
    try {
      const uploaderStats = new Map<string, {
        uploader: Uploader;
        videoCount: number;
        totalViews: number;
        avgViews: number;
        latestVideoTime: number;
      }>();
      
      console.log('开始通过API搜索发现杀戮尖塔UP主...');
      
      // 使用多个杀戮尖塔相关关键词搜索
      const keywords = [
        '杀戮尖塔 攻略',
        '杀戮尖塔 教学',
        '杀戮尖塔 实况',
        '杀戮尖塔 解说',
        '杀戮尖塔 战士',
        '杀戮尖塔 猎手', 
        '杀戮尖塔 鸡煲',
        '杀戮尖塔 观者',
        'Slay the Spire',
        'STS 攻略',
        '杀戮尖塔 build',
        '杀戮尖塔 通关'
      ];
      
      // 从每个关键词的搜索结果中收集UP主数据
      for (const keyword of keywords) {
        try {
          console.log(`搜索关键词: "${keyword}"`);
          
          // 搜索多页以获取更全面的UP主数据
          for (let page = 1; page <= 5; page++) {
            const result = await bilibiliAPI.searchVideos(keyword, page, 20);
            
            if (result.videos.length === 0) {
              console.log(`关键词 "${keyword}" 第${page}页无结果`);
              break;
            }
            
            console.log(`关键词 "${keyword}" 第${page}页返回 ${result.videos.length} 个视频`);
            
            // 分析每个视频的UP主
            for (const video of result.videos) {
              // 验证视频是否真的是杀戮尖塔相关
              if (!this.isSlayTheSpireVideo(video)) {
                continue;
              }
              
              const authorId = video.authorId;
              
              if (uploaderStats.has(authorId)) {
                // 更新现有UP主的统计数据
                const stats = uploaderStats.get(authorId)!;
                stats.videoCount++;
                stats.totalViews += video.playCount;
                stats.avgViews = stats.totalViews / stats.videoCount;
                stats.latestVideoTime = Math.max(stats.latestVideoTime, video.publishTime.getTime());
              } else {
                // 新发现的UP主，获取详细信息
                try {
                  const uploaderInfo = await bilibiliAPI.getUploaderInfo(authorId);
                  
                  // 验证UP主信息的有效性
                  if (this.isValidUploader(uploaderInfo)) {
                    uploaderStats.set(authorId, {
                      uploader: uploaderInfo,
                      videoCount: 1,
                      totalViews: video.playCount,
                      avgViews: video.playCount,
                      latestVideoTime: video.publishTime.getTime()
                    });
                    
                    console.log(`✅ 发现UP主: ${uploaderInfo.name} (粉丝: ${uploaderInfo.followerCount})`);
                  }
                } catch (error) {
                  console.warn(`获取UP主 ${authorId} 详细信息失败，使用基本信息`);
                  
                  // 使用视频中的基本信息
                  const basicUploader: Uploader = {
                    id: authorId,
                    name: video.author,
                    avatar: '', // 将通过代理处理
                    followerCount: 0, // API获取失败时显示0
                    description: '杀戮尖塔内容创作者',
                    url: this.getUploaderUrl(authorId),
                  };
                  
                  if (this.isValidUploader(basicUploader)) {
                    uploaderStats.set(authorId, {
                      uploader: basicUploader,
                      videoCount: 1,
                      totalViews: video.playCount,
                      avgViews: video.playCount,
                      latestVideoTime: video.publishTime.getTime()
                    });
                    
                    console.log(`✅ 使用基本信息: ${basicUploader.name}`);
                  }
                }
              }
            }
            
            // 添加延迟避免请求过快
            await new Promise(resolve => setTimeout(resolve, 300));
          }
        } catch (error) {
          console.warn(`搜索关键词 "${keyword}" 失败:`, error);
          continue;
        }
      }
      
      console.log(`总共发现 ${uploaderStats.size} 个杀戮尖塔UP主`);
      
      // 计算推荐度并排序
      const rankedUploaders = Array.from(uploaderStats.values())
        .map(stats => {
          const now = Date.now();
          const daysSinceLastVideo = (now - stats.latestVideoTime) / (1000 * 60 * 60 * 24);
          
          // 推荐度计算公式：
          // 1. 杀戮尖塔视频数量 (权重: 40%)
          // 2. 平均播放量 (权重: 30%) 
          // 3. 粉丝数 (权重: 20%)
          // 4. 活跃度 - 最近发视频的时间 (权重: 10%)
          
          const videoScore = Math.min(stats.videoCount * 1000, 20000); // 最多20分
          const viewScore = Math.min(stats.avgViews * 0.01, 10000); // 平均播放量分数
          const followerScore = Math.min((stats.uploader.followerCount || 0) * 0.001, 5000); // 粉丝数分数
          const activityScore = Math.max(1000 - daysSinceLastVideo * 10, 0); // 活跃度分数
          
          const totalScore = videoScore * 0.4 + viewScore * 0.3 + followerScore * 0.2 + activityScore * 0.1;
          
          return {
            ...stats,
            score: totalScore
          };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);
      
      const result = rankedUploaders.map(item => item.uploader);
      
      console.log(`最终推荐 ${result.length} 个UP主:`);
      result.forEach((uploader, index) => {
        const stats = rankedUploaders[index];
        console.log(`${index + 1}. ${uploader.name} - 视频:${stats.videoCount} 粉丝:${uploader.followerCount} 平均播放:${Math.round(stats.avgViews)}`);
      });
      
      return result;
    } catch (error) {
      console.error('获取推荐UP主失败:', error);
      throw error;
    }
  }

  /**
   * 判断视频是否是杀戮尖塔相关
   */
  private isSlayTheSpireVideo(video: any): boolean {
    const title = video.title.toLowerCase();
    const author = video.author.toLowerCase();
    
    // 杀戮尖塔相关关键词
    const stsKeywords = [
      '杀戮尖塔', 'slay the spire', 'sts',
      '战士', '猎手', '鸡煲', '观者',
      'ironclad', 'silent', 'defect', 'watcher'
    ];
    
    // 标题必须包含杀戮尖塔相关关键词
    const titleMatch = stsKeywords.some(keyword => title.includes(keyword));
    
    // 排除明显不相关的内容
    const excludeKeywords = [
      '王者荣耀', '英雄联盟', 'lol', '原神', '明日方舟',
      '和平精英', 'pubg', '绝地求生', '炉石传说'
    ];
    
    const hasExcluded = excludeKeywords.some(keyword => 
      title.includes(keyword) || author.includes(keyword)
    );
    
    return titleMatch && !hasExcluded;
  }

  /**
   * 验证UP主信息是否有效
   */
  private isValidUploader(uploader: Uploader): boolean {
    // 基本信息验证
    if (!uploader.name || uploader.name.trim().length === 0) {
      return false;
    }
    
    // 过滤明显不相关的UP主
    const name = uploader.name.toLowerCase();
    const blacklist = [
      '官方', 'official', '广告', 'ad', 'bot',
      '机器人', '自动', 'auto', '测试', 'test'
    ];
    
    const isBlacklisted = blacklist.some(word => name.includes(word));
    
    // 过滤名字过短或过长的UP主
    const nameLength = uploader.name.trim().length;
    const validLength = nameLength >= 2 && nameLength <= 20;
    
    return !isBlacklisted && validLength;
  }

  /**
   * 生成B站个人主页URL
   * @param uploaderId - UP主ID
   * @returns B站个人主页URL
   */
  getUploaderUrl(uploaderId: string): string {
    return `https://space.bilibili.com/${uploaderId}`;
  }
}

// 导出单例实例
export const uploaderService = new UploaderService();
