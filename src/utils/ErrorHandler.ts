/**
 * ErrorHandler - 统一错误处理工具
 * 需求: 2.4, 3.4, 8.3
 */

import { message } from 'antd';
import axios, { AxiosError } from 'axios';

/**
 * 网络错误类型
 */
export class NetworkError extends Error {
  constructor(message: string, public originalError?: Error) {
    super(message);
    this.name = 'NetworkError';
  }
}

/**
 * API错误类型
 */
export class APIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public originalError?: Error
  ) {
    super(message);
    this.name = 'APIError';
  }
}

/**
 * 错误处理器类
 */
export class ErrorHandler {
  /**
   * 处理网络错误
   * @param error - 错误对象
   * @returns 格式化的错误消息
   */
  static handleNetworkError(error: Error): string {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      
      if (axiosError.code === 'ECONNABORTED') {
        return '请求超时，请检查网络连接';
      }
      
      if (axiosError.code === 'ERR_NETWORK') {
        return '网络连接失败，请检查网络设置';
      }
      
      if (!axiosError.response) {
        return '网络连接失败，请检查网络设置';
      }
      
      return `网络错误: ${axiosError.message}`;
    }
    
    if (error instanceof NetworkError) {
      return error.message;
    }
    
    return '网络连接失败，请检查网络设置';
  }

  /**
   * 处理API错误
   * @param error - 错误对象
   * @returns 格式化的错误消息
   */
  static handleAPIError(error: Error): string {
    if (error instanceof APIError) {
      if (error.statusCode === 404) {
        return '请求的资源不存在';
      }
      
      if (error.statusCode === 403) {
        return '访问被拒绝，请稍后重试';
      }
      
      if (error.statusCode === 500) {
        return '服务器错误，请稍后重试';
      }
      
      if (error.statusCode && error.statusCode >= 400) {
        return `请求失败 (${error.statusCode}): ${error.message}`;
      }
      
      return error.message;
    }
    
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      
      if (axiosError.response) {
        const status = axiosError.response.status;
        
        if (status === 404) {
          return '请求的资源不存在';
        }
        
        if (status === 403) {
          return '访问被拒绝，请稍后重试';
        }
        
        if (status >= 500) {
          return '服务器错误，请稍后重试';
        }
        
        return `请求失败 (${status})`;
      }
    }
    
    return '加载失败，请稍后重试';
  }

  /**
   * 显示错误消息（使用Ant Design的message组件）
   * @param errorMessage - 错误消息
   * @param duration - 显示时长（秒），默认3秒
   */
  static showErrorMessage(errorMessage: string, duration: number = 3): void {
    message.error(errorMessage, duration);
  }

  /**
   * 重试请求
   * @param request - 请求函数
   * @param maxRetries - 最大重试次数，默认3次
   * @param retryDelay - 重试延迟（毫秒），默认1000ms
   * @returns 请求结果
   */
  static async retryRequest<T>(
    request: () => Promise<T>,
    maxRetries: number = 3,
    retryDelay: number = 1000
  ): Promise<T> {
    let lastError: Error | undefined;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await request();
      } catch (error) {
        lastError = error as Error;
        
        // 如果是最后一次尝试，直接抛出错误
        if (attempt === maxRetries - 1) {
          throw error;
        }

        // 如果是客户端错误（4xx），不重试
        if (axios.isAxiosError(error) && error.response) {
          const status = error.response.status;
          if (status >= 400 && status < 500) {
            throw error;
          }
        }

        // 等待后重试，使用指数退避策略
        await this.delay(retryDelay * (attempt + 1));
      }
    }

    throw lastError;
  }

  /**
   * 延迟函数
   * @param ms - 延迟毫秒数
   * @returns Promise
   */
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 处理通用错误并显示消息
   * @param error - 错误对象
   * @param customMessage - 自定义错误消息（可选）
   */
  static handleError(error: Error, customMessage?: string): void {
    let errorMessage: string;

    if (customMessage) {
      errorMessage = customMessage;
    } else if (axios.isAxiosError(error) || error instanceof NetworkError) {
      errorMessage = this.handleNetworkError(error);
    } else if (error instanceof APIError) {
      errorMessage = this.handleAPIError(error);
    } else {
      errorMessage = error.message || '发生未知错误';
    }

    this.showErrorMessage(errorMessage);
  }
}

// 导出便捷函数
export const handleNetworkError = ErrorHandler.handleNetworkError.bind(ErrorHandler);
export const handleAPIError = ErrorHandler.handleAPIError.bind(ErrorHandler);
export const showErrorMessage = ErrorHandler.showErrorMessage.bind(ErrorHandler);
export const retryRequest = ErrorHandler.retryRequest.bind(ErrorHandler);
export const handleError = ErrorHandler.handleError.bind(ErrorHandler);
