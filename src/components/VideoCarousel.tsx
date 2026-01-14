import React from 'react';
import { Carousel } from 'antd';
import type { Video } from '../models';
import { VideoCard } from './VideoCard';
import './VideoCarousel.css';

interface VideoCarouselProps {
  videos: Video[];
  onVideoClick: (video: Video) => void;
}

/**
 * VideoCarousel组件
 * 使用Ant Design Carousel实现横向滑动（Web环境）
 * 支持分页指示器
 * 渲染VideoCard列表
 * 使用React.memo优化渲染性能
 */
export const VideoCarousel: React.FC<VideoCarouselProps> = React.memo(({ videos, onVideoClick }) => {
  if (videos.length === 0) {
    return (
      <div className="video-carousel-empty">
        <p>暂无视频</p>
      </div>
    );
  }

  // 每页显示4个视频
  const videosPerPage = 4;
  const pages: Video[][] = [];
  
  for (let i = 0; i < videos.length; i += videosPerPage) {
    pages.push(videos.slice(i, i + videosPerPage));
  }

  return (
    <div className="video-carousel">
      <Carousel
        dots={true}
        autoplay={false}
        className="video-carousel-slider"
      >
        {pages.map((pageVideos, pageIndex) => (
          <div key={pageIndex} className="video-carousel-page">
            <div className="video-carousel-grid">
              {pageVideos.map((video) => (
                <VideoCard
                  key={video.id}
                  video={video}
                  onClick={onVideoClick}
                />
              ))}
            </div>
          </div>
        ))}
      </Carousel>
    </div>
  );
});
