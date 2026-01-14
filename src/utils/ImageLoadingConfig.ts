/**
 * 图片加载配置工具
 * 提供懒加载、缓存策略、超时和重试配置
 */

export interface ImageLoaderConfig {
  placeholder: string;        // 占位图本地路径
  errorImage: string;         // 加载失败时显示的图片
  cachePolicy: 'browser';     // 使用浏览器缓存策略
  timeout: number;            // 加载超时时间（毫秒）
  maxRetries: number;         // 最大重试次数
}

/**
 * 默认图片加载配置
 */
export const DEFAULT_IMAGE_CONFIG: ImageLoaderConfig = {
  placeholder: '/placeholder.png',
  errorImage: '/error-image.png',
  cachePolicy: 'browser',
  timeout: 10000, // 10秒超时
  maxRetries: 3,  // 最多重试3次
};

/**
 * Intersection Observer配置
 * 用于实现图片懒加载
 */
export const LAZY_LOAD_OPTIONS: IntersectionObserverInit = {
  root: null,
  rootMargin: '50px', // 提前50px开始加载
  threshold: 0.01,    // 元素1%可见时触发
};

/**
 * 创建Intersection Observer实例
 * @param callback 当元素进入视口时的回调函数
 * @returns IntersectionObserver实例
 */
export const createLazyLoadObserver = (
  callback: (entry: IntersectionObserverEntry) => void
): IntersectionObserver => {
  return new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        callback(entry);
      }
    });
  }, LAZY_LOAD_OPTIONS);
};

/**
 * 图片加载超时Promise
 * @param timeout 超时时间（毫秒）
 * @returns Promise，超时后reject
 */
export const createTimeoutPromise = (timeout: number): Promise<never> => {
  return new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error(`Image load timeout after ${timeout}ms`));
    }, timeout);
  });
};

/**
 * 带超时的图片加载
 * @param src 图片URL
 * @param timeout 超时时间（毫秒）
 * @returns Promise，成功时resolve，失败或超时时reject
 */
export const loadImageWithTimeout = (
  src: string,
  timeout: number = DEFAULT_IMAGE_CONFIG.timeout
): Promise<void> => {
  const imageLoadPromise = new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });

  return Promise.race([imageLoadPromise, createTimeoutPromise(timeout)]);
};

/**
 * 带重试的图片加载
 * @param src 图片URL
 * @param maxRetries 最大重试次数
 * @param timeout 超时时间（毫秒）
 * @returns Promise，成功时resolve，失败时reject
 */
export const loadImageWithRetry = async (
  src: string,
  maxRetries: number = DEFAULT_IMAGE_CONFIG.maxRetries,
  timeout: number = DEFAULT_IMAGE_CONFIG.timeout
): Promise<void> => {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      await loadImageWithTimeout(src, timeout);
      return; // 成功加载
    } catch (error) {
      lastError = error as Error;
      // 如果不是最后一次尝试，等待一段时间后重试
      if (attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
      }
    }
  }

  // 所有重试都失败
  throw lastError || new Error('Image load failed after retries');
};

/**
 * 设置浏览器缓存策略
 * 通过在请求头中添加cache-control来优化缓存
 * 注意：这需要服务器端配合设置正确的响应头
 */
export const getCacheHeaders = (): HeadersInit => {
  return {
    'Cache-Control': 'public, max-age=3600', // 缓存1小时
  };
};
