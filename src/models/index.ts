/**
 * 数据模型定义
 * 定义应用中使用的核心数据类型和接口
 */

/**
 * 职业类型枚举
 */
export enum CharacterType {
  IRONCLAD = 'ironclad',    // 战士
  SILENT = 'silent',        // 猎手
  DEFECT = 'defect',        // 鸡煲
  WATCHER = 'watcher'       // 观者
}

/**
 * 视频模型
 */
export interface Video {
  id: string;              // 视频ID（BV号）
  title: string;           // 视频标题
  cover: string;           // 封面图片URL
  author: string;          // 作者名称
  authorId: string;        // 作者ID
  duration: number;        // 视频时长（秒）
  playCount: number;       // 播放次数
  publishTime: Date;       // 发布时间
  url: string;             // B站视频URL
}

/**
 * UP主模型
 */
export interface Uploader {
  id: string;              // UP主ID
  name: string;            // UP主名称
  avatar: string;          // 头像URL
  followerCount: number;   // 粉丝数
  description: string;     // 简介
  url: string;             // B站个人主页URL
}

/**
 * 职业模型
 */
export interface Character {
  type: CharacterType;
  name: string;            // 中文名称
  icon: string;            // 职业图标本地路径（存储在应用资源中）
  description: string;     // 职业描述
}

/**
 * 搜索结果模型
 */
export interface SearchResult {
  query: string;           // 搜索关键词
  wikiUrl: string;         // Wiki页面URL
  timestamp: Date;         // 搜索时间
}
