/**
 * 图片代理工具
 * 处理B站图片的CORS问题
 */

import { appConfig } from '../config';

/**
 * 获取代理图片URL
 * @param originalUrl - 原始图片URL
 * @returns 代理后的图片URL
 */
export function getProxyImageUrl(originalUrl: string): string {
  if (!originalUrl) {
    return '';
  }
  
  // 如果是本地图片或已经是代理URL，直接返回
  if (originalUrl.startsWith('/') || originalUrl.includes('/api/bilibili/image')) {
    return originalUrl;
  }
  
  // 检查是否是B站图片
  const bilibiliImageDomains = [
    'i0.hdslb.com',
    'i1.hdslb.com',
    'i2.hdslb.com',
    'static.hdslb.com'
  ];
  
  try {
    const url = new URL(originalUrl);
    if (bilibiliImageDomains.includes(url.hostname)) {
      // 使用代理服务器
      const proxyBaseUrl = appConfig.apiProxyURL || '';
      return `${proxyBaseUrl}/api/bilibili/image?url=${encodeURIComponent(originalUrl)}`;
    }
  } catch (error) {
    console.warn('无效的图片URL:', originalUrl);
  }
  
  // 对于其他图片，直接返回原URL
  return originalUrl;
}

/**
 * 检查是否需要使用代理
 * @param url - 图片URL
 * @returns 是否需要代理
 */
export function needsProxy(url: string): boolean {
  if (!url || url.startsWith('/')) {
    return false;
  }
  
  try {
    const urlObj = new URL(url);
    return ['i0.hdslb.com', 'i1.hdslb.com', 'i2.hdslb.com', 'static.hdslb.com'].includes(urlObj.hostname);
  } catch {
    return false;
  }
}