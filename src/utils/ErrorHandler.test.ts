/**
 * ErrorHandler单元测试
 * 需求: 8.3
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AxiosError } from 'axios';
import { message } from 'antd';
import {
  ErrorHandler,
  NetworkError,
  APIError,
  handleNetworkError,
  handleAPIError,
  showErrorMessage,
  retryRequest,
  handleError,
} from './ErrorHandler';

// Mock Ant Design message
vi.mock('antd', () => ({
  message: {
    error: vi.fn(),
  },
}));

describe('ErrorHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('handleNetworkError', () => {
    it('应该处理超时错误', () => {
      const error = new Error('timeout') as AxiosError;
      error.isAxiosError = true;
      error.code = 'ECONNABORTED';

      const result = ErrorHandler.handleNetworkError(error);
      expect(result).toBe('请求超时，请检查网络连接');
    });

    it('应该处理网络连接错误', () => {
      const error = new Error('network error') as AxiosError;
      error.isAxiosError = true;
      error.code = 'ERR_NETWORK';

      const result = ErrorHandler.handleNetworkError(error);
      expect(result).toBe('网络连接失败，请检查网络设置');
    });

    it('应该处理没有响应的Axios错误', () => {
      const error = new Error('no response') as AxiosError;
      error.isAxiosError = true;
      error.response = undefined;

      const result = ErrorHandler.handleNetworkError(error);
      expect(result).toBe('网络连接失败，请检查网络设置');
    });

    it('应该处理NetworkError类型', () => {
      const error = new NetworkError('自定义网络错误');

      const result = ErrorHandler.handleNetworkError(error);
      expect(result).toBe('自定义网络错误');
    });

    it('应该处理通用错误', () => {
      const error = new Error('generic error');

      const result = ErrorHandler.handleNetworkError(error);
      expect(result).toBe('网络连接失败，请检查网络设置');
    });
  });

  describe('handleAPIError', () => {
    it('应该处理404错误', () => {
      const error = new APIError('Not found', 404);

      const result = ErrorHandler.handleAPIError(error);
      expect(result).toBe('请求的资源不存在');
    });

    it('应该处理403错误', () => {
      const error = new APIError('Forbidden', 403);

      const result = ErrorHandler.handleAPIError(error);
      expect(result).toBe('访问被拒绝，请稍后重试');
    });

    it('应该处理500错误', () => {
      const error = new APIError('Server error', 500);

      const result = ErrorHandler.handleAPIError(error);
      expect(result).toBe('服务器错误，请稍后重试');
    });

    it('应该处理其他4xx错误', () => {
      const error = new APIError('Bad request', 400);

      const result = ErrorHandler.handleAPIError(error);
      expect(result).toContain('请求失败 (400)');
    });

    it('应该处理没有状态码的APIError', () => {
      const error = new APIError('API错误消息');

      const result = ErrorHandler.handleAPIError(error);
      expect(result).toBe('API错误消息');
    });

    it('应该处理带响应的AxiosError', () => {
      const error = new Error('axios error') as AxiosError;
      error.isAxiosError = true;
      error.response = {
        status: 404,
        data: {},
        statusText: 'Not Found',
        headers: {},
        config: {} as any,
      };

      const result = ErrorHandler.handleAPIError(error);
      expect(result).toBe('请求的资源不存在');
    });

    it('应该处理通用错误', () => {
      const error = new Error('generic error');

      const result = ErrorHandler.handleAPIError(error);
      expect(result).toBe('加载失败，请稍后重试');
    });
  });

  describe('showErrorMessage', () => {
    it('应该调用message.error显示错误消息', () => {
      const errorMessage = '测试错误消息';
      ErrorHandler.showErrorMessage(errorMessage);

      expect(message.error).toHaveBeenCalledWith(errorMessage, 3);
    });

    it('应该支持自定义显示时长', () => {
      const errorMessage = '测试错误消息';
      const duration = 5;
      ErrorHandler.showErrorMessage(errorMessage, duration);

      expect(message.error).toHaveBeenCalledWith(errorMessage, duration);
    });
  });

  describe('retryRequest', () => {
    it('应该在第一次尝试成功时返回结果', async () => {
      const mockRequest = vi.fn().mockResolvedValue('success');

      const result = await ErrorHandler.retryRequest(mockRequest);

      expect(result).toBe('success');
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });

    it('应该在失败后重试最多3次', async () => {
      const mockRequest = vi
        .fn()
        .mockRejectedValueOnce(new Error('fail 1'))
        .mockRejectedValueOnce(new Error('fail 2'))
        .mockResolvedValue('success');

      const result = await ErrorHandler.retryRequest(mockRequest);

      expect(result).toBe('success');
      expect(mockRequest).toHaveBeenCalledTimes(3);
    });

    it('应该在所有重试失败后抛出错误', async () => {
      const mockRequest = vi.fn().mockRejectedValue(new Error('persistent failure'));

      await expect(ErrorHandler.retryRequest(mockRequest, 3)).rejects.toThrow(
        'persistent failure'
      );
      expect(mockRequest).toHaveBeenCalledTimes(3);
    });

    it('应该支持自定义最大重试次数', async () => {
      const mockRequest = vi.fn().mockRejectedValue(new Error('failure'));

      await expect(ErrorHandler.retryRequest(mockRequest, 2)).rejects.toThrow('failure');
      expect(mockRequest).toHaveBeenCalledTimes(2);
    });

    it('应该在遇到4xx错误时不重试', async () => {
      const error = new Error('client error') as AxiosError;
      error.isAxiosError = true;
      error.response = {
        status: 400,
        data: {},
        statusText: 'Bad Request',
        headers: {},
        config: {} as any,
      };

      const mockRequest = vi.fn().mockRejectedValue(error);

      await expect(ErrorHandler.retryRequest(mockRequest)).rejects.toThrow();
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });

    it('应该在遇到5xx错误时重试', async () => {
      const error = new Error('server error') as AxiosError;
      error.isAxiosError = true;
      error.response = {
        status: 500,
        data: {},
        statusText: 'Internal Server Error',
        headers: {},
        config: {} as any,
      };

      const mockRequest = vi
        .fn()
        .mockRejectedValueOnce(error)
        .mockResolvedValue('success');

      const result = await ErrorHandler.retryRequest(mockRequest);

      expect(result).toBe('success');
      expect(mockRequest).toHaveBeenCalledTimes(2);
    });
  });

  describe('handleError', () => {
    it('应该处理网络错误并显示消息', () => {
      const error = new NetworkError('网络错误');
      ErrorHandler.handleError(error);

      expect(message.error).toHaveBeenCalledWith('网络错误', 3);
    });

    it('应该处理API错误并显示消息', () => {
      const error = new APIError('API错误', 404);
      ErrorHandler.handleError(error);

      expect(message.error).toHaveBeenCalledWith('请求的资源不存在', 3);
    });

    it('应该使用自定义错误消息', () => {
      const error = new Error('原始错误');
      const customMessage = '自定义错误消息';
      ErrorHandler.handleError(error, customMessage);

      expect(message.error).toHaveBeenCalledWith(customMessage, 3);
    });

    it('应该处理通用错误', () => {
      const error = new Error('通用错误');
      ErrorHandler.handleError(error);

      expect(message.error).toHaveBeenCalledWith('通用错误', 3);
    });
  });

  describe('导出的便捷函数', () => {
    it('handleNetworkError应该正常工作', () => {
      const error = new NetworkError('测试');
      const result = handleNetworkError(error);
      expect(result).toBe('测试');
    });

    it('handleAPIError应该正常工作', () => {
      const error = new APIError('测试', 404);
      const result = handleAPIError(error);
      expect(result).toBe('请求的资源不存在');
    });

    it('showErrorMessage应该正常工作', () => {
      showErrorMessage('测试消息');
      expect(message.error).toHaveBeenCalledWith('测试消息', 3);
    });

    it('retryRequest应该正常工作', async () => {
      const mockRequest = vi.fn().mockResolvedValue('success');
      const result = await retryRequest(mockRequest);
      expect(result).toBe('success');
    });

    it('handleError应该正常工作', () => {
      const error = new Error('测试');
      handleError(error);
      expect(message.error).toHaveBeenCalled();
    });
  });
});
