import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { VideoCarousel } from './VideoCarousel';
import { Video } from '../models';
import * as fc from 'fast-check';

describe('VideoCarousel', () => {
  afterEach(() => {
    cleanup();
  });

  /**
   * 属性 3: 视频列表滑动功能
   * Feature: slay-the-spire-guide-app, Property 3: 视频列表滑动功能
   * 验证: 需求 2.2
   * 
   * 对于任何包含超过4个视频的列表，系统应当提供滑动页窗功能以浏览所有视频
   */
  it('Property 3: should enable carousel for video lists with more than 4 videos', () => {
    fc.assert(
      fc.property(
        // 生成包含5-20个随机视频的列表
        fc.array(
          fc.record({
            id: fc.string({ minLength: 1 }),
            title: fc.string({ minLength: 1 }),
            cover: fc.webUrl(),
            author: fc.string({ minLength: 1 }),
            authorId: fc.string({ minLength: 1 }),
            duration: fc.integer({ min: 1, max: 3600 }),
            playCount: fc.integer({ min: 0, max: 10000000 }),
            publishTime: fc.date(),
            url: fc.webUrl(),
          }),
          { minLength: 5, maxLength: 20 }
        ),
        (videos: Video[]) => {
          cleanup();
          
          const onVideoClick = vi.fn();
          const { container } = render(
            <VideoCarousel videos={videos} onVideoClick={onVideoClick} />
          );
          
          // 验证轮播组件存在
          const carousel = container.querySelector('.video-carousel');
          expect(carousel).toBeInTheDocument();
          
          // 验证轮播指示器存在（说明有多页）
          const dots = container.querySelector('.slick-dots');
          expect(dots).toBeInTheDocument();
          
          // 验证至少有2页（因为超过4个视频）
          const dotItems = container.querySelectorAll('.slick-dots li');
          const expectedPages = Math.ceil(videos.length / 4);
          expect(dotItems.length).toBe(expectedPages);
        }
      ),
      { numRuns: 100 }
    );
  });
});