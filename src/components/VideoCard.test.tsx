import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { VideoCard } from './VideoCard';
import { Video } from '../models';
import * as fc from 'fast-check';

describe('VideoCard', () => {
  afterEach(() => {
    cleanup();
  });

  /**
   * 属性 12: 图片加载失败处理
   * Feature: slay-the-spire-guide-app, Property 12: 图片加载失败处理
   * 验证: 需求 9.4
   * 
   * 对于任何远程图片加载失败的情况，系统应当显示占位图并提供重试选项
   */
  it('Property 12: should display placeholder when image fails to load', () => {
    fc.assert(
      fc.property(
        // 生成随机视频对象，使用无效的图片URL
        fc.record({
          id: fc.string({ minLength: 1 }),
          title: fc.string({ minLength: 1 }),
          cover: fc.constant('https://invalid-url-that-will-fail.com/image.jpg'),
          author: fc.string({ minLength: 1 }),
          authorId: fc.string({ minLength: 1 }),
          duration: fc.integer({ min: 1, max: 3600 }),
          playCount: fc.integer({ min: 0, max: 10000000 }),
          publishTime: fc.date(),
          url: fc.webUrl(),
        }),
        (video: Video) => {
          cleanup();
          
          const onClick = vi.fn();
          const { container } = render(<VideoCard video={video} onClick={onClick} />);
          
          // 模拟图片加载失败
          const img = container.querySelector('img');
          if (img) {
            fireEvent.error(img);
          }
          
          // 验证显示占位图
          const placeholder = screen.queryByText(/封面加载失败/);
          expect(placeholder).toBeInTheDocument();
          
          // 验证显示播放图标（占位图的一部分）
          const playIcon = container.querySelector('.video-card-placeholder');
          expect(playIcon).toBeInTheDocument();
        }
      ),
      { numRuns: 100 }
    );
  });
});