import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  DEFAULT_IMAGE_CONFIG,
  createLazyLoadObserver,
  loadImageWithRetry,
  type ImageLoaderConfig,
} from '../utils/ImageLoadingConfig';
import './ImageLoader.css';

interface ImageLoaderProps {
  src: string;
  alt: string;
  className?: string;
  config?: Partial<ImageLoaderConfig>;
  onLoad?: () => void;
  onError?: (error: Error) => void;
  lazyLoad?: boolean;
}

type LoadingState = 'idle' | 'loading' | 'loaded' | 'error';

/**
 * ImageLoader组件
 * 封装img标签并添加懒加载、占位图、错误处理和重试功能
 * 
 * 功能：
 * - 使用Intersection Observer API实现懒加载
 * - 显示占位图
 * - 加载失败显示错误图
 * - 支持重试功能（最多3次）
 * - 加载超时（10秒）
 */
export const ImageLoader: React.FC<ImageLoaderProps> = ({
  src,
  alt,
  className = '',
  config = {},
  onLoad,
  onError,
  lazyLoad = true,
}) => {
  const [loadingState, setLoadingState] = useState<LoadingState>('idle');
  const [actualSrc, setActualSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const mergedConfig = { ...DEFAULT_IMAGE_CONFIG, ...config };

  // 加载图片的函数
  const loadImage = async () => {
    if (!src) return;

    setLoadingState('loading');

    try {
      await loadImageWithRetry(src, mergedConfig.maxRetries, mergedConfig.timeout);
      setActualSrc(src);
      setLoadingState('loaded');
      onLoad?.();
    } catch (error) {
      setLoadingState('error');
      onError?.(error as Error);
    }
  };

  // 重试加载
  const handleRetry = useCallback(() => {
    loadImage();
  }, []);

  // 设置懒加载
  useEffect(() => {
    if (!lazyLoad) {
      // 不使用懒加载，直接加载
      loadImage();
      return;
    }

    if (!imgRef.current) return;

    // 创建Intersection Observer
    observerRef.current = createLazyLoadObserver((entry) => {
      if (entry.isIntersecting && loadingState === 'idle') {
        loadImage();
        // 加载后取消观察
        if (observerRef.current && entry.target) {
          observerRef.current.unobserve(entry.target);
        }
      }
    });

    // 开始观察
    observerRef.current.observe(imgRef.current);

    // 清理函数
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [src, lazyLoad]);

  // 渲染占位图
  if (loadingState === 'idle' || loadingState === 'loading') {
    return (
      <div ref={imgRef} className={`image-loader ${className}`}>
        <div className="image-loader-placeholder">
          <div className="image-loader-spinner" />
          {loadingState === 'loading' && <span>加载中...</span>}
        </div>
      </div>
    );
  }

  // 渲染错误图
  if (loadingState === 'error') {
    return (
      <div ref={imgRef} className={`image-loader image-loader-error ${className}`}>
        <div className="image-loader-error-content">
          <div className="image-loader-error-icon">⚠️</div>
          <div className="image-loader-error-text">图片加载失败</div>
          <button
            className="image-loader-retry-button"
            onClick={handleRetry}
            aria-label="重试加载图片"
          >
            重试
          </button>
        </div>
      </div>
    );
  }

  // 渲染成功加载的图片
  return (
    <div ref={imgRef} className={`image-loader ${className}`}>
      <img
        src={actualSrc || src}
        alt={alt}
        className="image-loader-img"
      />
    </div>
  );
};
