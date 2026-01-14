import React, { useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button, Spin, Alert } from 'antd';
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons';
import './VideoPage.css';

/**
 * VideoPage - 视频播放页面
 * 使用iframe嵌入B站视频页面
 * 需求: 2.3, 4.3, 8.1, 8.3
 */
export const VideoPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const url = searchParams.get('url');
  const title = searchParams.get('title');
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // 处理iframe加载完成
  const handleIframeLoad = useCallback(() => {
    setLoading(false);
    setError(null);
  }, []);

  // 处理iframe加载错误
  const handleIframeError = useCallback(() => {
    setLoading(false);
    setError('加载视频失败，请检查网络连接或稍后重试');
  }, []);

  // 重试加载
  const handleRetry = useCallback(() => {
    setLoading(true);
    setError(null);
    setRetryCount(prev => prev + 1);
  }, []);

  // 返回主页
  const handleBack = useCallback(() => {
    navigate('/');
  }, [navigate]);

  // 在新标签页打开
  const handleOpenInNewTab = useCallback(() => {
    if (url) {
      window.open(url, '_blank');
    }
  }, [url]);

  // 如果没有URL参数，显示错误
  if (!url) {
    return (
      <div className="video-page">
        <div className="video-header">
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={handleBack}
            className="back-button"
          >
            返回
          </Button>
        </div>
        <div className="video-error-container">
          <Alert
            message="错误"
            description="缺少视频URL参数"
            type="error"
            showIcon
          />
          <Button type="primary" onClick={handleBack} style={{ marginTop: 16 }}>
            返回主页
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="video-page">
      {/* 顶部导航栏 */}
      <div className="video-header">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={handleBack}
          className="back-button"
        >
          返回
        </Button>
        
        {title && (
          <h2 className="video-title">{title}</h2>
        )}
        
        <div className="video-actions">
          <Button
            icon={<ReloadOutlined />}
            onClick={handleRetry}
            disabled={loading}
          >
            重新加载
          </Button>
          <Button
            type="primary"
            onClick={handleOpenInNewTab}
          >
            在新标签页打开
          </Button>
        </div>
      </div>

      {/* 加载进度指示器 */}
      {loading && (
        <div className="video-loading">
          <Spin size="large" tip="正在加载视频..." />
        </div>
      )}

      {/* 错误提示 */}
      {error && (
        <div className="video-error-container">
          <Alert
            message="加载失败"
            description={error}
            type="error"
            showIcon
            action={
              <Button size="small" danger onClick={handleRetry}>
                重试
              </Button>
            }
          />
        </div>
      )}

      {/* iframe内容 - 响应式视频播放器 */}
      <div className="video-content" style={{ display: loading || error ? 'none' : 'block' }}>
        <div className="video-container">
          <iframe
            key={`${url}-${retryCount}`}
            src={url}
            title={title || 'B站视频'}
            className="video-iframe"
            onLoad={handleIframeLoad}
            onError={handleIframeError}
            sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
};
