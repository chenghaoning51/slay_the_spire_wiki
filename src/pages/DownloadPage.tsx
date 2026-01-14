import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Typography } from 'antd';
import { ArrowLeftOutlined, ShoppingCartOutlined, CloudDownloadOutlined } from '@ant-design/icons';
import './DownloadPage.css';

const { Title, Paragraph, Text } = Typography;

/**
 * DownloadPage - 游戏下载页面
 * 显示Steam购买链接和游戏介绍
 * 需求: 5.1, 5.2, 5.3
 */
export const DownloadPage: React.FC = () => {
  const navigate = useNavigate();
  
  const STEAM_URL = 'https://store.steampowered.com/app/646570/Slay_the_Spire/';

  // 返回主页
  const handleBack = () => {
    navigate('/');
  };

  // 打开Steam购买链接
  const handleOpenSteam = () => {
    window.open(STEAM_URL, '_blank');
  };

  return (
    <div className="download-page">
      {/* 顶部导航栏 */}
      <div className="download-header">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={handleBack}
          className="back-button"
        >
          返回
        </Button>
        <Title level={2} className="download-title">获取游戏</Title>
      </div>

      {/* 主要内容 */}
      <div className="download-content">
        {/* 游戏介绍卡片 */}
        <Card className="game-intro-card">
          <Title level={3}>关于《杀戮尖塔》</Title>
          <Paragraph>
            《杀戮尖塔》(Slay the Spire) 是一款融合了卡牌构筑和Roguelike元素的独立游戏。
            在游戏中，你将选择一个角色，攀登充满危险的尖塔，通过战斗收集卡牌，
            构建强大的卡组，挑战各种敌人和Boss。
          </Paragraph>
          <Paragraph>
            游戏特色：
          </Paragraph>
          <ul className="game-features">
            <li>动态的卡牌构筑系统</li>
            <li>四个独特的可玩角色，各具特色</li>
            <li>数百张卡牌和遗物可供收集</li>
            <li>每次游戏都有不同的体验</li>
            <li>深度的策略性和可玩性</li>
          </ul>
        </Card>

        {/* 购买链接卡片 */}
        <Card className="purchase-card">
          <div className="purchase-content">
            <CloudDownloadOutlined className="steam-icon" />
            <Title level={3}>Steam 购买</Title>
            <Paragraph className="purchase-notice">
              <Text strong type="warning">
                注意：这是购买链接，而非直接下载。
              </Text>
            </Paragraph>
            <Paragraph>
              《杀戮尖塔》在Steam平台上发售。点击下方按钮将跳转到Steam商店页面，
              您可以在那里查看游戏详情、价格信息并进行购买。
            </Paragraph>
            <Button
              type="primary"
              size="large"
              icon={<ShoppingCartOutlined />}
              onClick={handleOpenSteam}
              className="steam-button"
            >
              前往 Steam 商店购买
            </Button>
            <Paragraph className="steam-url-text">
              <Text type="secondary">
                链接: {STEAM_URL}
              </Text>
            </Paragraph>
          </div>
        </Card>

        {/* 游戏截图 */}
        <Card className="screenshots-card">
          <Title level={3}>游戏截图</Title>
          <div className="screenshots-grid">
            <div className="screenshot-placeholder">
              <Text type="secondary">战斗场景</Text>
            </div>
            <div className="screenshot-placeholder">
              <Text type="secondary">卡牌选择</Text>
            </div>
            <div className="screenshot-placeholder">
              <Text type="secondary">遗物收集</Text>
            </div>
            <div className="screenshot-placeholder">
              <Text type="secondary">Boss战斗</Text>
            </div>
          </div>
          <Paragraph className="screenshot-note">
            <Text type="secondary">
              更多游戏截图和视频请访问Steam商店页面
            </Text>
          </Paragraph>
        </Card>
      </div>
    </div>
  );
};
