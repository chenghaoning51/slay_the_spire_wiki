import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button, Spin, Alert } from 'antd';
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons';
import './UploaderPage.css';

/**
 * UploaderPage - UP主页面
 * 使用iframe加载B站个人主页或打开新标签页
 * 需求: 3.2, 8.3
 */
export const UploaderPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const url = searchParams.get('url');
  const name = searchParams.get('name');
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // 处理iframe加载完成
  const handleIframeLoad = () => {
    setLoading(false);
    setError(null);
  };

  // 处理iframe加载错误
  const handleIframeError = () => {
    setLoading(false);
    setError('加载UP主页面失败，请检查网络连接或稍后重试');
  };

  // 重试加载
  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRetryCount(prev => prev + 1);
  };

  // 返回主页
  const handleBack = () => {
    navigate('/');
  };

  // 在新标签页打开
  const handleOpenInNewTab = () => {
    if (url) {
      window.open(url, '_blank');
    }
  };

  // 如果没有URL参数，显示错误
  if (!url) {
    return (
      <div className="uploader-page">
        <div className="uploader-header">
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={handleBack}
            className="back-button"
          >
            返回
          </Button>
        </div>
        <div className="uploader-error-container">
          <Alert
            message="错误"
            description="缺少UP主页面URL参数"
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
    <div className="uploader-page">
      {/* 顶部导航栏 */}
      <div className="uploader-header">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={handleBack}
          className="back-button"
        >
          返回
        </Button>
        
        {name && (
          <h2 className="uploader-title">UP主: {name}</h2>
        )}
        
        <div className="uploader-actions">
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
        <div className="uploader-loading">
          <Spin size="large" tip="正在加载UP主页面..." />
        </div>
      )}

      {/* 错误提示 */}
      {error && (
        <div className="uploader-error-container">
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

      {/* iframe内容 */}
      <div className="uploader-content" style={{ display: loading || error ? 'none' : 'block' }}>
        <iframe
          key={`${url}-${retryCount}`}
          src={url}
          title={name || 'B站UP主'}
          className="uploader-iframe"
          onLoad={handleIframeLoad}
          onError={handleIframeError}
          sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
        />
      </div>
    </div>
  );
};
