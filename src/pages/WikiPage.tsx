import React, { useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button, Spin, Alert } from 'antd';
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons';
import './WikiPage.css';

/**
 * WikiPage - Wiki展示页面
 * 使用iframe加载灰机Wiki页面
 * 需求: 1.4, 8.2, 8.3
 */
export const WikiPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const url = searchParams.get('url');
  const query = searchParams.get('query');
  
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
    setError('加载Wiki页面失败，请检查网络连接或稍后重试');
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
      <div className="wiki-page">
        <div className="wiki-header">
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={handleBack}
            className="back-button"
          >
            返回
          </Button>
        </div>
        <div className="wiki-error-container">
          <Alert
            message="错误"
            description="缺少Wiki页面URL参数"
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
    <div className="wiki-page">
      {/* 顶部导航栏 */}
      <div className="wiki-header">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={handleBack}
          className="back-button"
        >
          返回
        </Button>
        
        {query && (
          <h2 className="wiki-title">搜索: {query}</h2>
        )}
        
        <div className="wiki-actions">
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
        <div className="wiki-loading">
          <Spin size="large" tip="正在加载Wiki页面..." />
        </div>
      )}

      {/* 错误提示 */}
      {error && (
        <div className="wiki-error-container">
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
      <div className="wiki-content" style={{ display: loading || error ? 'none' : 'block' }}>
        <iframe
          key={`${url}-${retryCount}`}
          src={url}
          title="灰机Wiki"
          className="wiki-iframe"
          onLoad={handleIframeLoad}
          onError={handleIframeError}
          sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
        />
      </div>
    </div>
  );
};
