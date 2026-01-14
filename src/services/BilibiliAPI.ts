/**
 * BilibiliAPI - 封装B站API调用
 * 需求: 2.1, 2.3, 3.1, 3.2, 4.3
 */

import axios, { type AxiosInstance } from 'axios';
import type { Video, Uploader } from '../models';
import { appConfig } from '../config';

/**
 * B站视频搜索结果接口
 */
export interface VideoSearchResult {
  videos: Video[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * B站UP主信息接口
 */
export type UploaderInfo = Uploader;

/**
 * B站视频详情接口
 */
export type VideoInfo = Video;

/**
 * API错误类
 */
export class APIError extends Error {
  statusCode?: number;
  originalError?: Error;

  constructor(
    message: string,
    statusCode?: number,
    originalError?: Error
  ) {
    super(message);
    this.name = 'APIError';
    this.statusCode = statusCode;
    this.originalError = originalError;
  }
}

export class BilibiliAPI {
  private axiosInstance: AxiosInstance;
  private readonly maxRetries: number = 3;
  private readonly retryDelay: number = 1000; // 1秒
  private readonly useProxy: boolean;
  private readonly proxyBaseURL: string;

  constructor(proxyBaseURL?: string) {
    this.useProxy = !!proxyBaseURL;
    this.proxyBaseURL = proxyBaseURL || '';
    
    this.axiosInstance = axios.create({
      timeout: appConfig.apiTimeout,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * 搜索视频
   * @param keyword - 搜索关键词
   * @param page - 页码（从1开始）
   * @param pageSize - 每页数量
   * @returns 视频搜索结果
   */
  async searchVideos(
    keyword: string,
    page: number = 1,
    pageSize: number = 20
  ): Promise<VideoSearchResult> {
    return this.retryRequest(async () => {
      try {
        const url = this.useProxy 
          ? `${this.proxyBaseURL}/api/bilibili/search`
          : 'https://api.bilibili.com/x/web-interface/search/type';
        
        const response = await this.axiosInstance.get(url, {
          params: {
            keyword,
            search_type: 'video',
            page,
            page_size: pageSize,
          },
        });

        if (response.data.code !== 0) {
          throw new APIError(
            `B站API返回错误: ${response.data.message}`,
            response.data.code
          );
        }

        const data = response.data.data;
        const videos: Video[] = (data.result || []).map((item: any) => ({
          id: item.bvid,
          title: this.stripHtmlTags(item.title),
          cover: item.pic.startsWith('//') ? `https:${item.pic}` : item.pic,
          author: item.author,
          authorId: String(item.mid),
          duration: item.duration,
          playCount: item.play,
          publishTime: new Date(item.pubdate * 1000),
          url: `https://www.bilibili.com/video/${item.bvid}`,
        }));

        return {
          videos,
          total: data.numResults || 0,
          page,
          pageSize,
        };
      } catch (error) {
        if (axios.isAxiosError(error)) {
          throw new APIError(
            `网络请求失败: ${error.message}`,
            error.response?.status,
            error
          );
        }
        throw error;
      }
    });
  }

  /**
   * 获取UP主信息
   * @param uploaderId - UP主ID
   * @returns UP主信息
   */
  async getUploaderInfo(uploaderId: string): Promise<UploaderInfo> {
    return this.retryRequest(async () => {
      try {
        const url = this.useProxy 
          ? `${this.proxyBaseURL}/api/bilibili/space`
          : 'https://api.bilibili.com/x/space/acc/info';
        
        const response = await this.axiosInstance.get(url, {
          params: {
            mid: uploaderId,
          },
        });

        if (response.data.code !== 0) {
          throw new APIError(
            `B站API返回错误: ${response.data.message}`,
            response.data.code
          );
        }

        const data = response.data.data;
        return {
          id: String(data.mid),
          name: data.name,
          avatar: data.face.startsWith('//') ? `https:${data.face}` : data.face,
          followerCount: data.follower || 0,
          description: data.sign || '',
          url: `https://space.bilibili.com/${data.mid}`,
        };
      } catch (error) {
        if (axios.isAxiosError(error)) {
          throw new APIError(
            `网络请求失败: ${error.message}`,
            error.response?.status,
            error
          );
        }
        throw error;
      }
    });
  }

  /**
   * 获取视频详情
   * @param videoId - 视频ID（BV号）
   * @returns 视频详情
   */
  async getVideoInfo(videoId: string): Promise<VideoInfo> {
    return this.retryRequest(async () => {
      try {
        const url = this.useProxy 
          ? `${this.proxyBaseURL}/api/bilibili/video`
          : 'https://api.bilibili.com/x/web-interface/view';
        
        const response = await this.axiosInstance.get(url, {
          params: {
            bvid: videoId,
          },
        });

        if (response.data.code !== 0) {
          throw new APIError(
            `B站API返回错误: ${response.data.message}`,
            response.data.code
          );
        }

        const data = response.data.data;
        return {
          id: data.bvid,
          title: data.title,
          cover: data.pic.startsWith('//') ? `https:${data.pic}` : data.pic,
          author: data.owner.name,
          authorId: String(data.owner.mid),
          duration: data.duration,
          playCount: data.stat.view,
          publishTime: new Date(data.pubdate * 1000),
          url: `https://www.bilibili.com/video/${data.bvid}`,
        };
      } catch (error) {
        if (axios.isAxiosError(error)) {
          throw new APIError(
            `网络请求失败: ${error.message}`,
            error.response?.status,
            error
          );
        }
        throw error;
      }
    });
  }

  /**
   * 重试请求逻辑
   * @param request - 请求函数
   * @returns 请求结果
   */
  private async retryRequest<T>(request: () => Promise<T>): Promise<T> {
    let lastError: Error | undefined;

    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        return await request();
      } catch (error) {
        lastError = error as Error;
        
        // 如果不是网络错误或最后一次尝试，直接抛出
        if (!(error instanceof APIError) || attempt === this.maxRetries - 1) {
          throw error;
        }

        // 等待后重试
        await this.delay(this.retryDelay * (attempt + 1));
      }
    }

    throw lastError;
  }

  /**
   * 延迟函数
   * @param ms - 延迟毫秒数
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 去除HTML标签
   * @param html - HTML字符串
   * @returns 纯文本
   */
  private stripHtmlTags(html: string): string {
    return html.replace(/<[^>]*>/g, '');
  }
}

// 导出单例实例
export const bilibiliAPI = new BilibiliAPI(appConfig.apiProxyURL);

console.log('🌐 使用Real API模式');
console.log(`   - 代理服务器: ${appConfig.apiProxyURL || '相对路径'}`);
console.log('   - 数据来源: B站真实API');
console.log('   - 适用环境: 生产环境');
