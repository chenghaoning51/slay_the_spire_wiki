import React from 'react';
import type { Character } from '../models';
import { CharacterType } from '../models';
import './CharacterSelector.css';

// 职业图标路径 - 直接使用public目录下的路径
const ironcladIcon = '/image/战士.webp';
const silentIcon = '/image/猎手.webp';
const defectIcon = '/image/鸡煲.webp';
const watcherIcon = '/image/观者.webp';

interface CharacterSelectorProps {
  characters?: Character[];
  selectedCharacter: Character | null;
  onCharacterSelect: (character: Character) => void;
}

// 默认职业配置
const defaultCharacters: Character[] = [
  {
    type: CharacterType.IRONCLAD,
    name: '战士',
    icon: ironcladIcon,
    description: '铁甲战士，擅长力量和防御',
  },
  {
    type: CharacterType.SILENT,
    name: '猎手',
    icon: silentIcon,
    description: '无声猎手，擅长毒药和技巧',
  },
  {
    type: CharacterType.DEFECT,
    name: '鸡煲',
    icon: defectIcon,
    description: '机械缺陷，擅长充能球和元素',
  },
  {
    type: CharacterType.WATCHER,
    name: '观者',
    icon: watcherIcon,
    description: '观察者，擅长姿态和神性',
  },
];

/**
 * CharacterSelector组件
 * 显示四个职业的本地icon图标（从assets/characters/加载）
 * 实现职业选择和高亮显示
 * 添加职业名称标签
 * 使用React.memo优化渲染性能
 */
export const CharacterSelector: React.FC<CharacterSelectorProps> = React.memo(({
  characters = defaultCharacters,
  selectedCharacter,
  onCharacterSelect,
}) => {
  const handleCharacterClick = (character: Character) => {
    onCharacterSelect(character);
  };

  return (
    <div className="character-selector">
      <div className="character-selector-title">选择职业</div>
      <div className="character-selector-grid">
        {characters.map((character) => {
          const isSelected = selectedCharacter?.type === character.type;
          return (
            <div
              key={character.type}
              className={`character-item ${isSelected ? 'selected' : ''}`}
              onClick={() => handleCharacterClick(character)}
            >
              <div className="character-icon-wrapper">
                <img
                  src={character.icon}
                  alt={character.name}
                  className="character-icon"
                />
              </div>
              <div className="character-name">{character.name}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
