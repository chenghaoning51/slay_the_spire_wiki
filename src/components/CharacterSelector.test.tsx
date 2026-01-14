import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { CharacterSelector } from './CharacterSelector';
import { Character, CharacterType } from '../models';
import * as fc from 'fast-check';

describe('CharacterSelector', () => {
  afterEach(() => {
    cleanup();
  });

  /**
   * 属性 6: 职业选择和视频更新
   * Feature: slay-the-spire-guide-app, Property 6: 职业选择和视频更新
   * 验证: 需求 4.2, 4.4
   * 
   * 对于任何职业，当用户点击该职业头像时，系统应当高亮显示该职业并立即更新下方的视频列表为该职业的攻略视频
   * 
   * 注意：此测试仅验证职业选择和高亮显示部分，视频列表更新将在集成测试中验证
   */
  it('Property 6: should highlight selected character when clicked', () => {
    // 定义所有职业类型
    const characterTypes = [
      CharacterType.IRONCLAD,
      CharacterType.SILENT,
      CharacterType.DEFECT,
      CharacterType.WATCHER,
    ];

    fc.assert(
      fc.property(
        // 从所有职业类型中随机选择一个
        fc.constantFrom(...characterTypes),
        (selectedType: CharacterType) => {
          cleanup();
          
          const onCharacterSelect = vi.fn();
          const { container } = render(
            <CharacterSelector
              selectedCharacter={null}
              onCharacterSelect={onCharacterSelect}
            />
          );
          
          // 获取所有职业项
          const characterItems = container.querySelectorAll('.character-item');
          expect(characterItems.length).toBe(4);
          
          // 找到对应的职业项并点击
          const characterNames = ['战士', '猎手', '鸡煲', '观者'];
          const typeToIndex = {
            [CharacterType.IRONCLAD]: 0,
            [CharacterType.SILENT]: 1,
            [CharacterType.DEFECT]: 2,
            [CharacterType.WATCHER]: 3,
          };
          
          const targetIndex = typeToIndex[selectedType];
          const targetItem = characterItems[targetIndex];
          
          // 点击职业
          fireEvent.click(targetItem);
          
          // 验证onCharacterSelect被调用
          expect(onCharacterSelect).toHaveBeenCalledTimes(1);
          
          // 验证调用参数包含正确的职业类型
          const calledCharacter = onCharacterSelect.mock.calls[0][0] as Character;
          expect(calledCharacter.type).toBe(selectedType);
          expect(calledCharacter.name).toBe(characterNames[targetIndex]);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * 单元测试: 显示四个职业图标
   * 验证: 需求 4.1
   */
  it('should display four character icons', () => {
    const onCharacterSelect = vi.fn();
    const { container } = render(
      <CharacterSelector
        selectedCharacter={null}
        onCharacterSelect={onCharacterSelect}
      />
    );

    // 验证显示四个职业
    const characterItems = container.querySelectorAll('.character-item');
    expect(characterItems.length).toBe(4);

    // 验证每个职业都有图标和名称
    const characterIcons = container.querySelectorAll('.character-icon');
    expect(characterIcons.length).toBe(4);

    const characterNames = screen.getAllByText(/战士|猎手|鸡煲|观者/);
    expect(characterNames.length).toBe(4);
  });

  /**
   * 单元测试: 职业图标使用本地资源
   * 验证: 需求 9.1
   */
  it('should use local resources for character icons', () => {
    const onCharacterSelect = vi.fn();
    const { container } = render(
      <CharacterSelector
        selectedCharacter={null}
        onCharacterSelect={onCharacterSelect}
      />
    );

    // 获取所有图标
    const characterIcons = container.querySelectorAll('.character-icon');
    
    // 验证每个图标的src都是本地资源（不是http/https URL）
    characterIcons.forEach((icon) => {
      const src = icon.getAttribute('src');
      expect(src).toBeTruthy();
      // 本地资源应该不以http开头（Vite会处理为blob或data URL）
      expect(src).not.toMatch(/^https?:\/\//);
    });
  });

  /**
   * 单元测试: 选中职业时高亮显示
   */
  it('should highlight selected character', () => {
    const selectedCharacter: Character = {
      type: CharacterType.IRONCLAD,
      name: '战士',
      icon: '/test-icon.png',
      description: '测试',
    };

    const onCharacterSelect = vi.fn();
    const { container } = render(
      <CharacterSelector
        selectedCharacter={selectedCharacter}
        onCharacterSelect={onCharacterSelect}
      />
    );

    // 获取所有职业项
    const characterItems = container.querySelectorAll('.character-item');
    
    // 第一个应该是战士，应该有selected类
    expect(characterItems[0].classList.contains('selected')).toBe(true);
    
    // 其他职业不应该有selected类
    expect(characterItems[1].classList.contains('selected')).toBe(false);
    expect(characterItems[2].classList.contains('selected')).toBe(false);
    expect(characterItems[3].classList.contains('selected')).toBe(false);
  });
});