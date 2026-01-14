import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { message, Spin, Button } from 'antd';
import { ReloadOutlined, LoadingOutlined } from '@ant-design/icons';
import { scrollPositionManager } from '../utils/ScrollPosition';
import { SearchBar } from '../components/SearchBar';
import { VideoCarousel } from '../components/VideoCarousel';
import { UploaderCard } from '../components/UploaderCard';
import { CharacterSelector } from '../components/CharacterSelector';
import { VideoCard } from '../components/VideoCard';
import { videoService } from '../services/VideoService';
import { uploaderService } from '../services/UploaderService';
import { wikiService } from '../services/WikiService';
import { cacheService } from '../services/CacheService';
import type { Video, Uploader, Character, CharacterType } from '../models';
import './HomePage.css';

/**
 * HomePage - 主页组件
 * 集成所有主要功能：搜索栏、热门视频、UP主推荐、分职业攻略
 * 需求: 1.2, 2.1, 3.1, 4.1, 7.1, 7.4
 */
export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  
  // 状态管理
  const [hotVideos, setHotVideos] = useState<Video[]>([]);
  const [recommendedUploaders, setRecommendedUploaders] = useState<Uploader[]>([]);
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [characterVideos, setCharacterVideos] = useState<Video[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMoreVideos, setHasMoreVideos] = useState(false);
  const [totalVideos, setTotalVideos] = useState(0);
  const pageSize = 20; // 每页显示20个视频
  
  const [loadingHotVideos, setLoadingHotVideos] = useState(false);
  const [loadingUploaders, setLoadingUploaders] = useState(false);
  const [loadingCharacterVideos, setLoadingCharacterVideos] = useState(false);
  
  const [hotVideosError, setHotVideosError] = useState<string | null>(null);
  const [uploadersError, setUploadersError] = useState<string | null>(null);
  const [characterVideosError, setCharacterVideosError] = useState<string | null>(null);

  // 加载热门视频
  const loadHotVideos = async (useCache: boolean = true) => {
    setLoadingHotVideos(true);
    setHotVideosError(null);
    
    try {
      // 尝试从缓存获取
      if (useCache) {
        const cachedVideos = cacheService.getCachedHotVideos();
        if (cachedVideos && cachedVideos.length > 0) {
          setHotVideos(cachedVideos);
          setLoadingHotVideos(false);
          return;
        }
      }
      
      // 从API获取
      const videos = await videoService.getHotVideos(8);
      setHotVideos(videos);
      
      // 缓存结果
      cacheService.cacheHotVideos(videos);
    } catch (error) {
      console.error('加载热门视频失败:', error);
      setHotVideosError('加载热门视频失败，请稍后重试');
      message.error('加载热门视频失败');
    } finally {
      setLoadingHotVideos(false);
    }
  };

  // 加载推荐UP主
  const loadRecommendedUploaders = async (useCache: boolean = true) => {
    setLoadingUploaders(true);
    setUploadersError(null);
    
    try {
      // 尝试从缓存获取
      if (useCache) {
        const cachedUploaders = cacheService.getCachedRecommendedUploaders();
        if (cachedUploaders && cachedUploaders.length > 0) {
          setRecommendedUploaders(cachedUploaders);
          setLoadingUploaders(false);
          return;
        }
      }
      
      // 从API获取
      const uploaders = await uploaderService.getRecommendedUploaders(6);
      setRecommendedUploaders(uploaders);
      
      // 缓存结果
      cacheService.cacheRecommendedUploaders(uploaders);
    } catch (error) {
      console.error('加载推荐UP主失败:', error);
      setUploadersError('加载推荐UP主失败，请稍后重试');
      message.error('加载推荐UP主失败');
    } finally {
      setLoadingUploaders(false);
    }
  };

  // 加载职业攻略视频
  const loadCharacterVideos = async (character: CharacterType, page: number = 1, useCache: boolean = true) => {
    console.log(`开始加载 ${character} 职业攻略视频（第${page}页）...`);
    setLoadingCharacterVideos(true);
    setCharacterVideosError(null);
    
    try {
      // 如果是第一页，尝试从缓存获取
      if (page === 1 && useCache) {
        const cachedVideos = cacheService.getCachedCharacterVideos(character);
        if (cachedVideos && cachedVideos.length > 0) {
          console.log(`从缓存获取到 ${cachedVideos.length} 个 ${character} 视频`);
          setCharacterVideos(cachedVideos.slice(0, pageSize));
          setCurrentPage(1);
          setHasMoreVideos(cachedVideos.length > pageSize);
          setTotalVideos(cachedVideos.length);
          setLoadingCharacterVideos(false);
          return;
        }
      }
      
      // 从API获取
      console.log(`从API获取 ${character} 职业攻略视频（第${page}页）...`);
      const result = await videoService.getCharacterVideos(character, page, pageSize);
      console.log(`API返回 ${result.videos.length} 个 ${character} 视频:`, result);
      
      if (page === 1) {
        // 第一页，替换所有视频
        setCharacterVideos(result.videos);
        setCurrentPage(1);
        // 缓存第一页结果
        cacheService.cacheCharacterVideos(character, result.videos);
      } else {
        // 后续页面，追加视频
        setCharacterVideos(prev => [...prev, ...result.videos]);
        setCurrentPage(page);
      }
      
      setHasMoreVideos(result.hasMore);
      setTotalVideos(result.total);
    } catch (error) {
      console.error('加载职业攻略视频失败:', error);
      setCharacterVideosError('加载职业攻略视频失败，请稍后重试');
      message.error('加载职业攻略视频失败');
    } finally {
      setLoadingCharacterVideos(false);
    }
  };

  // 初始加载
  useEffect(() => {
    loadHotVideos();
    loadRecommendedUploaders();
    
    // 恢复滚动位置（延迟执行，确保内容已加载）
    const timer = setTimeout(() => {
      scrollPositionManager.restorePosition('home', 500);
    }, 1000);
    
    // 设置页面卸载时保存滚动位置
    const handleBeforeUnload = () => {
      scrollPositionManager.savePosition('home');
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      clearTimeout(timer);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  // 处理搜索
  const handleSearch = useCallback((query: string) => {
    // 保存当前滚动位置
    scrollPositionManager.savePosition('home');
    
    const wikiUrl = wikiService.searchWiki(query);
    
    // 保存搜索历史
    cacheService.addSearchHistory({
      query,
      wikiUrl,
      timestamp: new Date(),
    });
    
    // 导航到Wiki页面
    navigate(`/wiki?url=${encodeURIComponent(wikiUrl)}&query=${encodeURIComponent(query)}`);
  }, [navigate]);

  // 处理视频点击
  const handleVideoClick = useCallback((video: Video) => {
    // 保存当前滚动位置
    scrollPositionManager.savePosition('home');
    
    // 导航到视频播放页面
    navigate(`/video?url=${encodeURIComponent(video.url)}&title=${encodeURIComponent(video.title)}`);
  }, [navigate]);

  // 处理UP主点击
  const handleUploaderClick = useCallback((uploader: Uploader) => {
    // 保存当前滚动位置
    scrollPositionManager.savePosition('home');
    
    window.open(uploader.url, '_blank');
  }, []);

  // 处理职业选择
  const handleCharacterSelect = useCallback((character: Character) => {
    console.log('选择职业:', character);
    setSelectedCharacter(character);
    setCurrentPage(1);
    setCharacterVideos([]);
    loadCharacterVideos(character.type, 1);
  }, []);

  // 加载更多视频
  const handleLoadMore = useCallback(() => {
    if (selectedCharacter && hasMoreVideos && !loadingCharacterVideos) {
      loadCharacterVideos(selectedCharacter.type, currentPage + 1, false);
    }
  }, [selectedCharacter, hasMoreVideos, loadingCharacterVideos, currentPage]);

  // 刷新所有数据
  const handleRefreshAll = useCallback(() => {
    // 清除所有缓存
    cacheService.clearAllCache();
    
    loadHotVideos(false);
    loadRecommendedUploaders(false);
    if (selectedCharacter) {
      setCurrentPage(1);
      setCharacterVideos([]);
      loadCharacterVideos(selectedCharacter.type, 1, false);
    }
    message.success('已清除缓存并刷新数据');
  }, [selectedCharacter]);

  return (
    <div className="home-page">
      {/* 顶部刷新按钮 */}
      <div className="home-header">
        <Button
          icon={<ReloadOutlined />}
          onClick={handleRefreshAll}
          className="refresh-button"
        >
          刷新全部
        </Button>
      </div>

      {/* 搜索栏 - 顶部 */}
      <section className="home-section search-section">
        <SearchBar onSearch={handleSearch} />
      </section>

      {/* 热门视频推荐 */}
      <section className="home-section hot-videos-section">
        <h2 className="section-title">热门视频</h2>
        {loadingHotVideos ? (
          <div className="loading-container">
            <Spin size="large" tip="加载中..." />
          </div>
        ) : hotVideosError ? (
          <div className="error-container">
            <p className="error-message">{hotVideosError}</p>
            <Button onClick={() => loadHotVideos(false)}>重试</Button>
          </div>
        ) : hotVideos.length === 0 ? (
          <div className="empty-container">
            <p>暂无热门视频</p>
          </div>
        ) : (
          <VideoCarousel videos={hotVideos} onVideoClick={handleVideoClick} />
        )}
      </section>

      {/* UP主推荐 */}
      <section className="home-section uploaders-section">
        <h2 className="section-title">推荐UP主</h2>
        {loadingUploaders ? (
          <div className="loading-container">
            <Spin size="large" tip="加载中..." />
          </div>
        ) : uploadersError ? (
          <div className="error-container">
            <p className="error-message">{uploadersError}</p>
            <Button onClick={() => loadRecommendedUploaders(false)}>重试</Button>
          </div>
        ) : recommendedUploaders.length === 0 ? (
          <div className="empty-container">
            <p>暂无推荐UP主</p>
          </div>
        ) : (
          <div className="uploaders-grid">
            {recommendedUploaders.map((uploader) => (
              <UploaderCard
                key={uploader.id}
                uploader={uploader}
                onClick={handleUploaderClick}
              />
            ))}
          </div>
        )}
      </section>

      {/* 分职业攻略视频 - 底部 */}
      <section className="home-section character-section">
        <h2 className="section-title">职业攻略</h2>
        <CharacterSelector
          selectedCharacter={selectedCharacter}
          onCharacterSelect={handleCharacterSelect}
        />
        
        {selectedCharacter && (
          <div className="character-videos">
            <h3 className="character-videos-title">
              {selectedCharacter.name}攻略视频
              <span className="video-count">
                {totalVideos > 0 && `（共${totalVideos}个视频）`}
              </span>
            </h3>
            {loadingCharacterVideos && currentPage === 1 ? (
              <div className="loading-container">
                <Spin size="large" tip="加载中..." />
              </div>
            ) : characterVideosError ? (
              <div className="error-container">
                <p className="error-message">{characterVideosError}</p>
                <Button onClick={() => loadCharacterVideos(selectedCharacter.type, 1, false)}>
                  重试
                </Button>
              </div>
            ) : characterVideos.length === 0 ? (
              <div className="empty-container">
                <p>暂无{selectedCharacter.name}攻略视频</p>
              </div>
            ) : (
              <>
                <div className="character-videos-grid">
                  {characterVideos.map((video) => (
                    <VideoCard
                      key={video.id}
                      video={video}
                      onClick={handleVideoClick}
                    />
                  ))}
                </div>
                
                {/* 加载更多按钮 */}
                {hasMoreVideos && (
                  <div className="load-more-container">
                    <Button
                      type="primary"
                      size="large"
                      loading={loadingCharacterVideos}
                      onClick={handleLoadMore}
                      icon={loadingCharacterVideos ? <LoadingOutlined /> : undefined}
                    >
                      {loadingCharacterVideos ? '加载中...' : '加载更多视频'}
                    </Button>
                  </div>
                )}
                
                {/* 分页信息 */}
                {!hasMoreVideos && characterVideos.length > pageSize && (
                  <div className="pagination-info">
                    <p>已显示全部 {characterVideos.length} 个视频</p>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
