import React from 'react';
import { Card } from 'antd';
import { PlayCircleOutlined } from '@ant-design/icons';
import { getProxyImageUrl } from '../utils/ImageProxy';
import type { Video } from '../models';
import './VideoCard.css';

const { Meta } = Card;

interface VideoCardProps {
  video: Video;
  onClick?: (video: Video) => void;
}

/**
 * VideoCard组件
 * 显示视频封面、标题、作者、播放次数
 * 使用简单的img标签处理封面图片加载
 * 使用React.memo优化渲染性能
 */
export const VideoCard: React.FC<VideoCardProps> = React.memo(({ video, onClick }) => {
  const handleClick = () => {
    if (onClick) {
      onClick(video);
    }
  };

  const formatPlayCount = (count: number): string => {
    if (count >= 10000) {
      return `${(count / 10000).toFixed(1)}万`;
    }
    return count.toString();
  };

  return (
    <Card
      hoverable
      className="video-card"
      onClick={handleClick}
      cover={
        <div className="video-card-cover">
          <img
            src={getProxyImageUrl(video.cover)}
            alt={video.title}
            className="video-card-image"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              const parent = target.parentElement;
              if (parent) {
                parent.innerHTML = `
                  <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; background: #f5f5f5;">
                    <div style="font-size: 48px; color: #999;">⚠️</div>
                    <div style="color: #999; font-size: 12px; margin-top: 8px;">图片加载失败</div>
                    <button onclick="location.reload()" style="margin-top: 8px; padding: 4px 8px; font-size: 10px;">重试</button>
                  </div>
                `;
              }
            }}
          />
          <div className="video-card-duration">
            {Math.floor(video.duration / 60)}:{String(video.duration % 60).padStart(2, '0')}
          </div>
        </div>
      }
    >
      <Meta
        title={<div className="video-card-title">{video.title}</div>}
        description={
          <div className="video-card-info">
            <div className="video-card-author">{video.author}</div>
            <div className="video-card-stats">
              <PlayCircleOutlined /> {formatPlayCount(video.playCount)}
            </div>
          </div>
        }
      />
    </Card>
  );
});
