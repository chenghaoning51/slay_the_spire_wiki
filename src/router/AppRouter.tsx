import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Layout, Menu, Spin } from 'antd';
import { HomeOutlined, BookOutlined, DownloadOutlined } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import './AppRouter.css';

// 使用React.lazy实现代码分割
const HomePage = lazy(() => import('../pages/HomePage').then(module => ({ default: module.HomePage })));
const WikiPage = lazy(() => import('../pages/WikiPage').then(module => ({ default: module.WikiPage })));
const VideoPage = lazy(() => import('../pages/VideoPage').then(module => ({ default: module.VideoPage })));
const UploaderPage = lazy(() => import('../pages/UploaderPage').then(module => ({ default: module.UploaderPage })));
const MechanicsPage = lazy(() => import('../pages/MechanicsPage').then(module => ({ default: module.MechanicsPage })));
const DownloadPage = lazy(() => import('../pages/DownloadPage').then(module => ({ default: module.DownloadPage })));

const { Header, Content } = Layout;

/**
 * AppRouter - 应用路由配置
 * 配置所有页面路由和导航菜单
 * 需求: 所有需求（路由基础）
 */
export const AppRouter: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // 菜单项配置
  const menuItems = [
    {
      key: '/',
      icon: <HomeOutlined />,
      label: '主页',
    },
    {
      key: '/mechanics',
      icon: <BookOutlined />,
      label: '游戏机制',
    },
    {
      key: '/download',
      icon: <DownloadOutlined />,
      label: '获取游戏',
    },
  ];

  // 处理菜单点击
  const handleMenuClick = (e: { key: string }) => {
    navigate(e.key);
  };

  // 获取当前选中的菜单项
  const getSelectedKey = () => {
    const path = location.pathname;
    // 对于子页面（wiki, video, uploader），不高亮任何菜单项
    if (['/wiki', '/video', '/uploader'].includes(path)) {
      return '';
    }
    return path;
  };

  return (
    <Layout className="app-layout">
      {/* 顶部导航栏 */}
      <Header className="app-header">
        <div className="app-logo">
          <h1 className="app-title">杀戮尖塔攻略</h1>
        </div>
        <Menu
          theme="dark"
          mode="horizontal"
          selectedKeys={[getSelectedKey()]}
          items={menuItems}
          onClick={handleMenuClick}
          className="app-menu"
        />
      </Header>

      {/* 主要内容区域 */}
      <Content className="app-content">
        <Suspense fallback={
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            minHeight: '400px' 
          }}>
            <Spin size="large" tip="加载中..." />
          </div>
        }>
          <Routes>
            {/* 主页 */}
            <Route path="/" element={<HomePage />} />
            
            {/* Wiki页面 - 接收url和query参数 */}
            <Route path="/wiki" element={<WikiPage />} />
            
            {/* 视频播放页面 - 接收url和title参数 */}
            <Route path="/video" element={<VideoPage />} />
            
            {/* UP主页面 - 接收url和name参数 */}
            <Route path="/uploader" element={<UploaderPage />} />
            
            {/* 游戏机制介绍页面 */}
            <Route path="/mechanics" element={<MechanicsPage />} />
            
            {/* 游戏下载页面 */}
            <Route path="/download" element={<DownloadPage />} />
            
            {/* 404页面 - 重定向到主页 */}
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </Content>
    </Layout>
  );
};
