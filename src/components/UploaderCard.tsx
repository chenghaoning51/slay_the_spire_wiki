import React, { useState, useCallback } from 'react';
import { Card, Avatar } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { getProxyImageUrl } from '../utils/ImageProxy';
import type { Uploader } from '../models';
import './UploaderCard.css';

interface UploaderCardProps {
  uploader: Uploader;
  onClick?: (uploader: Uploader) => void;
}

/**
 * UploaderCard组件
 * 显示UP主头像和名字
 * 使用简单的Avatar组件处理头像加载
 * 实现点击事件处理
 * 添加占位图和错误处理
 * 使用React.memo优化渲染性能
 */
export const UploaderCard: React.FC<UploaderCardProps> = React.memo(({ uploader, onClick }) => {
  const [avatarError, setAvatarError] = useState(false);

  const handleClick = () => {
    if (onClick) {
      onClick(uploader);
    }
  };

  const handleAvatarError = useCallback(() => {
    setAvatarError(true);
    return false; // Ant Design Avatar expects boolean return
  }, []);

  const formatFollowerCount = (count: number): string => {
    if (count >= 10000) {
      return `${(count / 10000).toFixed(1)}万粉丝`;
    }
    return `${count}粉丝`;
  };

  return (
    <Card
      hoverable
      className="uploader-card"
      onClick={handleClick}
    >
      <div className="uploader-card-content">
        {!avatarError ? (
          <Avatar
            size={64}
            src={getProxyImageUrl(uploader.avatar)}
            onError={handleAvatarError}
            className="uploader-avatar"
          />
        ) : (
          <Avatar
            size={64}
            icon={<UserOutlined />}
            className="uploader-avatar uploader-avatar-error"
          />
        )}
        <div className="uploader-info">
          <div className="uploader-name">{uploader.name}</div>
          <div className="uploader-followers">{formatFollowerCount(uploader.followerCount)}</div>
          {uploader.description && (
            <div className="uploader-description">{uploader.description}</div>
          )}
        </div>
      </div>
    </Card>
  );
});
