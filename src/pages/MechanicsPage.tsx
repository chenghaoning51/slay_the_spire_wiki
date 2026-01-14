import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Typography } from 'antd';
import { ArrowLeftOutlined, BookOutlined } from '@ant-design/icons';
import './MechanicsPage.css';

const { Title, Paragraph, Text } = Typography;

/**
 * 游戏机制分类
 */
interface MechanicCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
}

/**
 * 游戏机制详情
 */
interface MechanicDetail {
  categoryId: string;
  title: string;
  content: string;
  terms: { term: string; definition: string; wikiLink?: string }[];
}

/**
 * 机制分类列表
 */
const mechanicCategories: MechanicCategory[] = [
  {
    id: 'cards',
    name: '卡牌',
    description: '了解各种卡牌的效果和使用技巧',
    icon: '🃏',
  },
  {
    id: 'relics',
    name: '遗物',
    description: '探索强大的遗物及其组合策略',
    icon: '💎',
  },
  {
    id: 'potions',
    name: '药水',
    description: '掌握药水的使用时机和效果',
    icon: '🧪',
  },
  {
    id: 'enemies',
    name: '敌人',
    description: '了解敌人的行为模式和应对策略',
    icon: '👹',
  },
  {
    id: 'powers',
    name: '能力',
    description: '学习各种能力卡的效果和叠加机制',
    icon: '⚡',
  },
  {
    id: 'events',
    name: '事件',
    description: '探索随机事件的选择和后果',
    icon: '🎲',
  },
];

/**
 * 机制详细说明数据
 */
const mechanicDetails: Record<string, MechanicDetail> = {
  cards: {
    categoryId: 'cards',
    title: '卡牌系统',
    content: `卡牌是杀戮尖塔的核心机制。每个职业都有独特的卡牌池，包括攻击牌、技能牌和能力牌。
    
    攻击牌用于对敌人造成伤害，技能牌提供防御或其他效果，能力牌则在战斗中持续生效。
    
    卡牌升级可以增强效果，合理构建卡组是通关的关键。`,
    terms: [
      {
        term: '攻击牌',
        definition: '用于对敌人造成伤害的卡牌',
        wikiLink: 'https://sts.huijiwiki.com/wiki/攻击牌',
      },
      {
        term: '技能牌',
        definition: '提供防御、抽牌或其他辅助效果的卡牌',
        wikiLink: 'https://sts.huijiwiki.com/wiki/技能牌',
      },
      {
        term: '能力牌',
        definition: '在战斗中持续生效的卡牌',
        wikiLink: 'https://sts.huijiwiki.com/wiki/能力牌',
      },
      {
        term: '升级',
        definition: '增强卡牌效果的机制',
        wikiLink: 'https://sts.huijiwiki.com/wiki/升级',
      },
    ],
  },
  relics: {
    categoryId: 'relics',
    title: '遗物系统',
    content: `遗物是永久性的被动效果，可以极大地改变游戏策略。
    
    遗物分为普通、稀有和事件遗物。某些遗物组合可以产生强大的协同效果。
    
    选择合适的遗物是构建强力卡组的重要环节。`,
    terms: [
      {
        term: '普通遗物',
        definition: '较为常见的遗物，提供基础效果',
        wikiLink: 'https://sts.huijiwiki.com/wiki/普通遗物',
      },
      {
        term: '稀有遗物',
        definition: '强大的遗物，效果显著',
        wikiLink: 'https://sts.huijiwiki.com/wiki/稀有遗物',
      },
      {
        term: '事件遗物',
        definition: '通过特定事件获得的遗物',
        wikiLink: 'https://sts.huijiwiki.com/wiki/事件遗物',
      },
      {
        term: '协同效果',
        definition: '多个遗物或卡牌配合产生的增强效果',
      },
    ],
  },
  potions: {
    categoryId: 'potions',
    title: '药水系统',
    content: `药水是一次性使用的强力道具，可以在关键时刻扭转战局。
    
    药水槽位有限，需要合理管理和使用。某些遗物可以增加药水槽位或提升药水效果。
    
    在困难战斗前保留强力药水是明智的选择。`,
    terms: [
      {
        term: '药水槽位',
        definition: '可携带药水的数量上限',
        wikiLink: 'https://sts.huijiwiki.com/wiki/药水',
      },
      {
        term: '力量药水',
        definition: '增加攻击力的药水',
        wikiLink: 'https://sts.huijiwiki.com/wiki/力量药水',
      },
      {
        term: '格挡药水',
        definition: '提供大量格挡的药水',
        wikiLink: 'https://sts.huijiwiki.com/wiki/格挡药水',
      },
    ],
  },
  enemies: {
    categoryId: 'enemies',
    title: '敌人系统',
    content: `了解敌人的行为模式对于制定战斗策略至关重要。
    
    每个敌人都有独特的攻击模式和能力。精英怪和Boss战需要特别的准备和策略。
    
    观察敌人的意图图标可以帮助你做出正确的决策。`,
    terms: [
      {
        term: '意图',
        definition: '敌人下回合将要执行的行动',
        wikiLink: 'https://sts.huijiwiki.com/wiki/意图',
      },
      {
        term: '精英怪',
        definition: '强大的敌人，击败后获得更好的奖励',
        wikiLink: 'https://sts.huijiwiki.com/wiki/精英怪',
      },
      {
        term: 'Boss',
        definition: '每层的最终敌人，需要充分准备',
        wikiLink: 'https://sts.huijiwiki.com/wiki/Boss',
      },
      {
        term: '负面状态',
        definition: '敌人施加的削弱效果',
        wikiLink: 'https://sts.huijiwiki.com/wiki/负面状态',
      },
    ],
  },
  powers: {
    categoryId: 'powers',
    title: '能力系统',
    content: `能力是在战斗中持续生效的效果，可以叠加。
    
    能力分为正面能力和负面能力。合理使用能力牌可以建立强大的战斗引擎。
    
    某些能力可以无限叠加，形成滚雪球效应。`,
    terms: [
      {
        term: '力量',
        definition: '增加或减少攻击伤害的能力',
        wikiLink: 'https://sts.huijiwiki.com/wiki/力量',
      },
      {
        term: '敏捷',
        definition: '增加或减少格挡值的能力',
        wikiLink: 'https://sts.huijiwiki.com/wiki/敏捷',
      },
      {
        term: '虚弱',
        definition: '减少敌人攻击伤害的负面状态',
        wikiLink: 'https://sts.huijiwiki.com/wiki/虚弱',
      },
      {
        term: '易伤',
        definition: '增加受到伤害的负面状态',
        wikiLink: 'https://sts.huijiwiki.com/wiki/易伤',
      },
    ],
  },
  events: {
    categoryId: 'events',
    title: '事件系统',
    content: `事件是探索过程中遇到的随机遭遇，提供选择和后果。
    
    事件可能给予奖励、惩罚或特殊选项。了解事件的可能结果有助于做出明智的选择。
    
    某些事件只在特定条件下出现。`,
    terms: [
      {
        term: '问号房间',
        definition: '可能触发随机事件的房间',
        wikiLink: 'https://sts.huijiwiki.com/wiki/问号房间',
      },
      {
        term: '神龛',
        definition: '提供升级或移除卡牌的事件',
        wikiLink: 'https://sts.huijiwiki.com/wiki/神龛',
      },
      {
        term: '商店',
        definition: '购买卡牌、遗物和药水的地方',
        wikiLink: 'https://sts.huijiwiki.com/wiki/商店',
      },
      {
        term: '休息站',
        definition: '恢复生命或升级卡牌的地方',
        wikiLink: 'https://sts.huijiwiki.com/wiki/休息站',
      },
    ],
  },
};

/**
 * MechanicsPage - 游戏机制介绍页面
 * 需求: 6.1, 6.2, 6.3
 */
export const MechanicsPage: React.FC = () => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // 返回主页
  const handleBack = useCallback(() => {
    if (selectedCategory) {
      setSelectedCategory(null);
    } else {
      navigate('/');
    }
  }, [selectedCategory, navigate]);

  // 选择分类
  const handleCategorySelect = useCallback((categoryId: string) => {
    setSelectedCategory(categoryId);
  }, []);

  // 打开Wiki链接
  const handleTermClick = useCallback((wikiLink?: string) => {
    if (wikiLink) {
      window.open(wikiLink, '_blank');
    }
  }, []);

  // 渲染分类列表
  const renderCategoryList = () => (
    <div className="mechanics-page">
      <div className="mechanics-header">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={handleBack}
          className="back-button"
        >
          返回主页
        </Button>
        <Title level={2} className="mechanics-title">
          <BookOutlined /> 游戏机制介绍
        </Title>
      </div>

      <div className="category-grid">
        {mechanicCategories.map((category) => (
          <Card
            key={category.id}
            hoverable
            className="category-card"
            onClick={() => handleCategorySelect(category.id)}
          >
            <div className="category-icon">{category.icon}</div>
            <Title level={3} className="category-name">
              {category.name}
            </Title>
            <Paragraph className="category-description">
              {category.description}
            </Paragraph>
          </Card>
        ))}
      </div>
    </div>
  );

  // 渲染详细说明
  const renderDetailView = () => {
    if (!selectedCategory) return null;

    const detail = mechanicDetails[selectedCategory];
    if (!detail) return null;

    return (
      <div className="mechanics-page">
        <div className="mechanics-header">
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={handleBack}
            className="back-button"
          >
            返回分类
          </Button>
          <Title level={2} className="mechanics-title">
            {detail.title}
          </Title>
        </div>

        <Card className="detail-card">
          <Paragraph className="detail-content">
            {detail.content.split('\n').map((line, index) => (
              <React.Fragment key={index}>
                {line}
                {index < detail.content.split('\n').length - 1 && <br />}
              </React.Fragment>
            ))}
          </Paragraph>

          <Title level={4} className="terms-title">
            专业术语
          </Title>
          <div className="terms-list">
            {detail.terms.map((term, index) => (
              <div key={index} className="term-item">
                <Text
                  strong
                  className={term.wikiLink ? 'term-name clickable' : 'term-name'}
                  onClick={() => handleTermClick(term.wikiLink)}
                >
                  {term.term}
                </Text>
                <Text className="term-definition">: {term.definition}</Text>
                {term.wikiLink && (
                  <Text type="secondary" className="term-link">
                    {' '}
                    (点击查看详情)
                  </Text>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  };

  return selectedCategory ? renderDetailView() : renderCategoryList();
};
