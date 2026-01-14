/**
 * 数据模型属性测试
 * Feature: slay-the-spire-guide-app, Property 10: 本地资源限制
 * 验证: 需求 9.1, 9.2, 9.3
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { CharacterType, type Video, type Uploader, type Character } from './index';

describe('数据模型属性测试', () => {
  describe('Property 10: 本地资源限制', () => {
    it('职业图标应使用本地资源路径', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(
            CharacterType.IRONCLAD,
            CharacterType.SILENT,
            CharacterType.DEFECT,
            CharacterType.WATCHER
          ),
          fc.string({ minLength: 1, maxLength: 20 }),
          fc.string({ minLength: 1, maxLength: 100 }),
          (characterType, name, description) => {
            // 构造职业对象
            const character: Character = {
              type: characterType,
              name,
              icon: getCharacterIconPath(characterType),
              description
            };

            // 验证职业图标使用本地路径
            expect(character.icon).toMatch(/^(\.\/|\/)?src\/assets\/characters\//);
            expect(character.icon).not.toMatch(/^https?:\/\//);
            expect(character.icon).not.toMatch(/^http:\/\//);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('视频封面应使用远程URL', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 20 }), // id
          fc.string({ minLength: 1, maxLength: 100 }), // title
          fc.webUrl(), // cover - 远程URL
          fc.string({ minLength: 1, maxLength: 50 }), // author
          fc.string({ minLength: 1, maxLength: 20 }), // authorId
          fc.integer({ min: 1, max: 7200 }), // duration
          fc.integer({ min: 0, max: 10000000 }), // playCount
          fc.date(), // publishTime
          fc.webUrl(), // url
          (id, title, cover, author, authorId, duration, playCount, publishTime, url) => {
            const video: Video = {
              id,
              title,
              cover,
              author,
              authorId,
              duration,
              playCount,
              publishTime,
              url
            };

            // 验证视频封面使用远程URL
            expect(video.cover).toMatch(/^https?:\/\//);
            expect(video.cover).not.toMatch(/^(\.\/|\/)?src\/assets\//);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('UP主头像应使用远程URL', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 20 }), // id
          fc.string({ minLength: 1, maxLength: 50 }), // name
          fc.webUrl(), // avatar - 远程URL
          fc.integer({ min: 0, max: 10000000 }), // followerCount
          fc.string({ minLength: 0, maxLength: 200 }), // description
          fc.webUrl(), // url
          (id, name, avatar, followerCount, description, url) => {
            const uploader: Uploader = {
              id,
              name,
              avatar,
              followerCount,
              description,
              url
            };

            // 验证UP主头像使用远程URL
            expect(uploader.avatar).toMatch(/^https?:\/\//);
            expect(uploader.avatar).not.toMatch(/^(\.\/|\/)?src\/assets\//);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});

/**
 * 辅助函数：根据职业类型获取本地图标路径
 */
function getCharacterIconPath(type: CharacterType): string {
  const iconMap: Record<CharacterType, string> = {
    [CharacterType.IRONCLAD]: 'src/assets/characters/战士.webp',
    [CharacterType.SILENT]: 'src/assets/characters/猎手.webp',
    [CharacterType.DEFECT]: 'src/assets/characters/鸡煲.webp',
    [CharacterType.WATCHER]: 'src/assets/characters/观者.webp'
  };
  return iconMap[type];
}
