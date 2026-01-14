# 设计文档

## 概述

杀戮尖塔攻略软件是一款基于现代Web技术开发的单页应用（SPA），为玩家提供全面的游戏资料查询、视频攻略、UP主推荐等服务。应用采用模块化架构，通过集成B站API和灰机Wiki实现内容聚合，为用户提供一站式的游戏攻略体验。应用将在本地开发，后期部署到服务器上并通过域名访问。

应用的资源策略：仅在本地存储四个职业的icon图标，所有其他资源（视频封面、UP主头像、Wiki内容等）均通过网络从B站和灰机Wiki动态获取，确保内容的实时性和应用包体积的精简。

### 技术栈选择

- **前端框架**: React 18+（使用函数组件和Hooks）
- **构建工具**: Vite（快速开发和构建）
- **状态管理**: React Context API + Hooks
- **路由**: React Router v6
- **网络请求**: Axios
- **UI组件库**: Ant Design 或 Material-UI
- **样式方案**: CSS Modules 或 Styled Components
- **数据持久化**: LocalStorage / SessionStorage
- **本地资源**: 仅包含四个职业的icon图标，其他所有资源（视频封面、UP主头像等）从外部API获取
- **部署**: Nginx（静态文件服务器）

## 架构

### 整体架构

应用采用三层架构模式：

```mermaid
graph TB
    subgraph "表现层 Presentation Layer"
        A[主页 HomePage]
        B[搜索页 SearchPage]
        C[视频播放页 VideoPage]
        D[UP主页 UploaderPage]
        E[机制介绍页 MechanicsPage]
    end
    
    subgraph "业务逻辑层 Business Logic Layer"
        F[视频服务 VideoService]
        G[搜索服务 SearchService]
        H[UP主服务 UploaderService]
        I[Wiki服务 WikiService]
    end
    
    subgraph "数据层 Data Layer"
        J[B站API BilibiliAPI]
        K[灰机Wiki WikiAPI]
        L[本地缓存 LocalCache]
    end
    
    A --> F
    A --> H
    B --> G
    B --> I
    C --> F
    D --> H
    E --> I
    
    F --> J
    F --> L
    G --> K
    H --> J
    H --> L
    I --> K
```

### 模块划分

1. **UI模块**: 负责界面展示和用户交互
2. **服务模块**: 封装业务逻辑和API调用
3. **数据模块**: 管理数据获取、缓存和持久化
4. **导航模块**: 处理页面跳转和路由

## 组件和接口

### 核心组件

#### 1. HomePage（主页组件）

**职责**: 展示应用主页，包含搜索栏、热门视频、UP主推荐和分职业攻略

**接口**:
```typescript
interface HomePageProps {
  // React Router提供的导航功能
}

interface HomePageState {
  hotVideos: Video[];
  recommendedUploaders: Uploader[];
  selectedCharacter: Character;
  characterVideos: Video[];
  loading: boolean;
  error: string | null;
}
```

**主要方法**:
- `loadHotVideos()`: 加载热门视频
- `loadRecommendedUploaders()`: 加载推荐UP主
- `loadCharacterVideos(character: Character)`: 加载指定职业的攻略视频
- `handleVideoClick(video: Video)`: 处理视频点击事件
- `handleUploaderClick(uploader: Uploader)`: 处理UP主点击事件

#### 2. SearchBar（搜索栏组件）

**职责**: 提供搜索输入和提交功能

**接口**:
```typescript
interface SearchBarProps {
  onSearch: (query: string) => void;
  placeholder?: string;
}

interface SearchBarState {
  query: string;
}
```

#### 3. VideoCarousel（视频轮播组件）

**职责**: 展示视频列表，支持滑动浏览

**接口**:
```typescript
interface VideoCarouselProps {
  videos: Video[];
  onVideoClick: (video: Video) => void;
}
```

#### 4. CharacterSelector（职业选择器组件）

**职责**: 展示四个职业并处理选择

**接口**:
```typescript
interface CharacterSelectorProps {
  characters: Character[];
  selectedCharacter: Character | null;
  onCharacterSelect: (character: Character) => void;
}
```

### 服务接口

#### 1. VideoService（视频服务）

**职责**: 处理视频相关的业务逻辑

```typescript
interface VideoService {
  getHotVideos(keyword: string, limit: number): Promise<Video[]>;
  getCharacterVideos(character: Character): Promise<Video[]>;
  getVideoUrl(videoId: string): string;
}
```

#### 2. UploaderService（UP主服务）

**职责**: 处理UP主推荐相关逻辑

```typescript
interface UploaderService {
  getRecommendedUploaders(keyword: string): Promise<Uploader[]>;
  getUploaderUrl(uploaderId: string): string;
}
```

#### 3. WikiService（Wiki服务）

**职责**: 处理Wiki查询相关逻辑

```typescript
interface WikiService {
  searchWiki(query: string): string;
  getWikiUrl(content: string): string;
}
```

#### 4. BilibiliAPI（B站API）

**职责**: 封装B站API调用（支持真实API和Mock实现）

```typescript
interface BilibiliAPI {
  searchVideos(keyword: string, page: number, pageSize: number): Promise<VideoSearchResult>;
  getUploaderInfo(uploaderId: string): Promise<UploaderInfo>;
  getVideoInfo(videoId: string): Promise<VideoInfo>;
}

// Mock实现
class MockBilibiliAPI implements BilibiliAPI {
  private mockVideos: Video[];
  private mockUploaders: Uploader[];
  
  constructor() {
    // 初始化Mock数据
    this.mockVideos = this.generateMockVideos();
    this.mockUploaders = this.generateMockUploaders();
  }
  
  async searchVideos(keyword: string, page: number, pageSize: number): Promise<VideoSearchResult> {
    // 模拟网络延迟
    await this.delay(500);
    
    // 根据关键词过滤视频
    const filteredVideos = this.mockVideos.filter(v => 
      v.title.includes(keyword) || keyword.includes('杀戮尖塔')
    );
    
    return {
      videos: filteredVideos.slice(0, pageSize),
      total: filteredVideos.length,
      page,
      pageSize
    };
  }
  
  async getUploaderInfo(uploaderId: string): Promise<UploaderInfo> {
    await this.delay(300);
    const uploader = this.mockUploaders.find(u => u.id === uploaderId);
    if (!uploader) {
      throw new Error('UP主不存在');
    }
    return uploader;
  }
  
  async getVideoInfo(videoId: string): Promise<VideoInfo> {
    await this.delay(300);
    const video = this.mockVideos.find(v => v.id === videoId);
    if (!video) {
      throw new Error('视频不存在');
    }
    return video;
  }
  
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  private generateMockVideos(): Video[] {
    // 返回预定义的Mock视频数据
    return [
      {
        id: 'BV1xx411c7mD',
        title: '杀戮尖塔 战士20心完美通关攻略',
        cover: 'https://picsum.photos/seed/sts1/320/200',
        author: '尖塔大师',
        authorId: '123456',
        duration: 1800,
        playCount: 150000,
        publishTime: new Date('2024-01-15'),
        url: 'https://www.bilibili.com/video/BV1xx411c7mD'
      },
      // ... 更多Mock数据
    ];
  }
  
  private generateMockUploaders(): Uploader[] {
    // 返回预定义的Mock UP主数据
    return [
      {
        id: '123456',
        name: '尖塔大师',
        avatar: 'https://picsum.photos/seed/avatar1/100/100',
        followerCount: 50000,
        description: '专注杀戮尖塔攻略分享',
        url: 'https://space.bilibili.com/123456'
      },
      // ... 更多Mock数据
    ];
  }
}

// 真实API实现（当前因CORS问题无法使用）
class RealBilibiliAPI implements BilibiliAPI {
  // ... 真实API实现
}

// 工厂函数：根据环境选择实现
function createBilibiliAPI(): BilibiliAPI {
  const useMock = import.meta.env.VITE_USE_MOCK_API !== 'false';
  return useMock ? new MockBilibiliAPI() : new RealBilibiliAPI();
}
```

## 数据模型

### Video（视频模型）

```typescript
interface Video {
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
```

### Uploader（UP主模型）

```typescript
interface Uploader {
  id: string;              // UP主ID
  name: string;            // UP主名称
  avatar: string;          // 头像URL
  followerCount: number;   // 粉丝数
  description: string;     // 简介
  url: string;             // B站个人主页URL
}
```

### Character（职业模型）

```typescript
enum CharacterType {
  IRONCLAD = 'ironclad',    // 战士
  SILENT = 'silent',        // 猎手
  DEFECT = 'defect',        // 鸡煲
  WATCHER = 'watcher'       // 观者
}

interface Character {
  type: CharacterType;
  name: string;            // 中文名称
  icon: string;            // 职业图标本地路径（存储在应用资源中）
  description: string;     // 职业描述
}
```

### SearchResult（搜索结果模型）

```typescript
interface SearchResult {
  query: string;           // 搜索关键词
  wikiUrl: string;         // Wiki页面URL
  timestamp: Date;         // 搜索时间
}
```

## API集成设计

### CORS跨域问题与解决方案

**问题描述**:
直接从浏览器前端调用B站API会遇到CORS（跨域资源共享）策略限制，导致所有API请求被浏览器阻止。这是一个架构层面的问题，需要在设计阶段明确解决方案。

**解决方案：Mock数据（当前实现）**

在开发和演示阶段，我们采用Mock数据方案：

1. **实现方式**:
   - 创建MockBilibiliAPI类，实现与BilibiliAPI相同的接口
   - 使用预定义的静态数据模拟API响应
   - 通过环境变量或配置文件切换真实API和Mock API

2. **优点**:
   - 无需额外的服务器资源
   - 开发和测试速度快
   - 不受网络状况影响
   - 避免频繁调用B站API导致的限流问题

3. **缺点**:
   - 数据不是实时的
   - 仅适合开发、测试和演示环境

4. **未来迁移路径**:
   - 生产环境可以部署CORS代理服务器
   - 或使用Nginx反向代理转发API请求
   - 接口设计保持一致，便于切换

### B站API集成（Mock实现）

Mock数据模拟以下B站API接口：

1. **视频搜索**: 模拟B站搜索接口
   - 原始端点: `https://api.bilibili.com/x/web-interface/search/type`
   - Mock实现: 返回预定义的视频列表
   - 参数: `keyword`, `search_type=video`, `page`, `page_size`

2. **UP主信息**: 模拟B站用户信息接口
   - 原始端点: `https://api.bilibili.com/x/space/acc/info`
   - Mock实现: 返回预定义的UP主信息
   - 参数: `mid` (UP主ID)

3. **视频播放**: 通过iframe嵌入B站视频页面（不受CORS影响）
   - URL格式: `https://www.bilibili.com/video/{BV号}`
   - 或使用B站播放器嵌入代码

4. **推荐算法**: 基于关键词"杀戮尖塔"搜索，按播放量和发布时间排序
   - Mock实现: 返回预定义的热门视频列表

### 灰机Wiki集成

1. **搜索功能**: 直接构造Wiki URL
   - URL格式: `https://sts.huijiwiki.com/wiki/{搜索内容}`
   - 使用iframe或新标签页在浏览器中展示

2. **内容展示**: 使用iframe加载Wiki页面或直接打开新标签页

### 缓存策略

1. **热门视频**: 使用LocalStorage缓存30分钟
2. **UP主推荐**: 使用LocalStorage缓存1小时
3. **职业攻略视频**: 使用LocalStorage缓存1小时
4. **搜索历史**: 持久化存储在LocalStorage，保留最近20条

## 资源管理策略

### 本地资源

应用仅在本地存储以下资源：

1. **四个职业icon图标**
   - 战士 (Ironclad): `assets/characters/ironclad.png`
   - 猎手 (Silent): `assets/characters/silent.png`
   - 鸡煲 (Defect): `assets/characters/defect.png`
   - 观者 (Watcher): `assets/characters/watcher.png`

2. **应用UI资源**
   - 应用图标
   - 启动画面
   - 占位图（用于图片加载失败时显示）

### 远程资源获取

所有其他资源均从外部API动态获取：

1. **视频封面**: 从B站API获取视频信息时包含封面URL
   - 字段: `video.cover` 或 `video.pic`
   - 使用React Native的`<Image>`组件加载远程图片

2. **UP主头像**: 从B站API获取UP主信息时包含头像URL
   - 字段: `uploader.avatar` 或 `uploader.face`
   - 使用React Native的`<Image>`组件加载远程图片

3. **Wiki内容**: 通过iframe直接加载灰机Wiki页面或打开新标签页
   - 无需下载，实时展示最新内容

### 图片加载优化

```typescript
interface ImageLoaderConfig {
  placeholder: string;        // 占位图本地路径
  errorImage: string;         // 加载失败时显示的图片
  cachePolicy: 'browser';     // 使用浏览器缓存策略
  timeout: number;            // 加载超时时间（毫秒）
}
```

**实现策略**:
- 使用浏览器原生的图片缓存机制
- 设置合适的HTTP缓存头（Cache-Control）
- 加载超时: 10秒
- 失败重试: 最多3次
- 使用懒加载（Lazy Loading）优化首屏加载速度

## 错误处理

### 错误类型

1. **网络错误**: 网络连接失败或超时
2. **API错误**: B站API返回错误
3. **数据解析错误**: 响应数据格式不正确
4. **资源加载错误**: 图片或视频加载失败

### 错误处理策略

```typescript
interface ErrorHandler {
  handleNetworkError(error: Error): void;
  handleAPIError(error: APIError): void;
  handleParseError(error: Error): void;
  showErrorMessage(message: string): void;
  retryRequest(request: () => Promise<any>, maxRetries: number): Promise<any>;
}
```

### 用户反馈

- 网络错误: 显示"网络连接失败，请检查网络设置"，提供重试按钮
- API错误: 显示"加载失败，请稍后重试"
- 资源加载失败: 显示占位图，提供重新加载选项
- 空数据: 显示"暂无相关内容"

## 正确性属性

*属性是一个特征或行为，应该在系统的所有有效执行中保持为真——本质上是关于系统应该做什么的形式化陈述。属性充当人类可读规范和机器可验证正确性保证之间的桥梁。*


### 属性列表

**属性 1: 搜索URL生成正确性**
*对于任何*非空搜索词，系统生成的Wiki URL应当符合格式 `https://sts.huijiwiki.com/wiki/{搜索词}`，并且在iframe或新标签页中正确加载该页面
**验证: 需求 1.1, 1.4**

**属性 2: 空输入验证**
*对于任何*仅包含空白字符的字符串（包括空字符串、空格、制表符等），系统应当拒绝搜索提交并保持当前状态不变
**验证: 需求 1.3**

**属性 3: 视频列表滑动功能**
*对于任何*包含超过4个视频的列表，系统应当提供滑动页窗功能以浏览所有视频
**验证: 需求 2.2**

**属性 4: 视频点击导航**
*对于任何*视频对象，当用户点击该视频时，系统应当打开对应的B站视频页面，URL格式为 `https://www.bilibili.com/video/{视频BV号}`
**验证: 需求 2.3, 4.3**

**属性 5: UP主点击导航**
*对于任何*UP主对象，当用户点击该UP主的头像或名字时，系统应当打开该UP主的B站个人主页，URL格式为 `https://space.bilibili.com/{UP主ID}`
**验证: 需求 3.2**

**属性 6: 职业选择和视频更新**
*对于任何*职业，当用户点击该职业头像时，系统应当高亮显示该职业并立即更新下方的视频列表为该职业的攻略视频
**验证: 需求 4.2, 4.4**

**属性 7: 专业术语链接**
*对于任何*包含专业术语的机制说明文本，系统应当为每个专业术语提供解释或链接到相关资料
**验证: 需求 6.3**

**属性 8: 外部内容加载失败处理**
*对于任何*外部内容（视频、图片、Wiki页面）加载失败的情况，系统应当显示错误说明并提供重试选项
**验证: 需求 8.3**

**属性 9: URL有效性**
*对于任何*系统生成的视频链接、UP主链接或Wiki链接，该链接应当符合对应平台的有效URL格式
**验证: 需求 8.4**

**属性 10: 本地资源限制**
*对于任何*需要显示的图标资源，如果是职业图标，系统应当使用本地存储的四个职业icon；如果是其他图片资源（视频封面、UP主头像），系统应当从远程API获取
**验证: 需求 9.1, 9.2, 9.3**

**属性 11: 远程图片加载超时**
*对于任何*远程图片加载请求，如果加载时间超过10秒，系统应当停止加载并显示加载失败提示
**验证: 需求 9.6**

**属性 12: 图片加载失败处理**
*对于任何*远程图片加载失败的情况，系统应当显示占位图并提供重试选项
**验证: 需求 9.4**

## 测试策略

### 双重测试方法

我们将采用单元测试和基于属性的测试相结合的方法，以确保全面的代码覆盖和正确性验证。

#### 单元测试

单元测试用于验证特定示例、边缘情况和错误条件：

1. **UI组件测试**
   - 测试主页按正确顺序显示所有组件（需求 7.1）
   - 测试搜索栏显示在主页最上方（需求 1.2）
   - 测试显示4个热门视频封面（需求 2.1）
   - 测试显示UP主头像和名字（需求 3.1）
   - 测试显示四个职业头像（需求 4.1）
   - 测试空视频列表显示提示信息（需求 4.5）
   - 测试Steam购买链接存在且标注正确（需求 5.1, 5.2, 5.3）
   - 测试游戏机制介绍内容存在（需求 6.1）

2. **错误处理测试**
   - 测试热门视频加载失败显示错误信息（需求 2.4）
   - 测试UP主推荐加载失败显示错误信息（需求 3.4）

3. **集成测试**
   - 测试B站API调用和响应解析
   - 测试WebView加载Wiki页面
   - 测试缓存读写功能

#### 基于属性的测试

基于属性的测试用于验证通用属性在所有输入下都成立。我们将使用 **fast-check** 库（JavaScript/TypeScript的属性测试库）来实现。

**配置要求**:
- 每个属性测试至少运行 **100次迭代**
- 每个测试必须引用设计文档中的属性编号
- 标签格式: **Feature: slay-the-spire-guide-app, Property {编号}: {属性文本}**

**属性测试列表**:

1. **属性 1 测试: 搜索URL生成**
   - 生成随机非空字符串作为搜索词
   - 验证生成的URL格式正确
   - 验证URL可以被正确解析
   - **Feature: slay-the-spire-guide-app, Property 1: 搜索URL生成正确性**

2. **属性 2 测试: 空输入验证**
   - 生成各种空白字符组合（空格、制表符、换行符等）
   - 验证所有空白输入都被拒绝
   - 验证状态保持不变
   - **Feature: slay-the-spire-guide-app, Property 2: 空输入验证**

3. **属性 3 测试: 视频列表滑动**
   - 生成包含5-20个随机视频的列表
   - 验证滑动功能被启用
   - **Feature: slay-the-spire-guide-app, Property 3: 视频列表滑动功能**

4. **属性 4 测试: 视频点击导航**
   - 生成随机视频对象（包含有效的BV号）
   - 模拟点击事件
   - 验证生成的B站URL格式正确
   - **Feature: slay-the-spire-guide-app, Property 4: 视频点击导航**

5. **属性 5 测试: UP主点击导航**
   - 生成随机UP主对象（包含有效的UP主ID）
   - 模拟点击事件
   - 验证生成的B站个人主页URL格式正确
   - **Feature: slay-the-spire-guide-app, Property 5: UP主点击导航**

6. **属性 6 测试: 职业选择和视频更新**
   - 遍历所有职业类型
   - 模拟点击事件
   - 验证职业被高亮且视频列表更新
   - **Feature: slay-the-spire-guide-app, Property 6: 职业选择和视频更新**

7. **属性 7 测试: 专业术语链接**
   - 生成包含预定义专业术语的随机文本
   - 验证每个术语都有解释或链接
   - **Feature: slay-the-spire-guide-app, Property 7: 专业术语链接**

8. **属性 8 测试: 外部内容加载失败处理**
   - 模拟各种加载失败场景（网络错误、404等）
   - 验证错误信息显示
   - 验证重试选项存在
   - **Feature: slay-the-spire-guide-app, Property 8: 外部内容加载失败处理**

9. **属性 9 测试: URL有效性**
   - 生成随机的视频ID、UP主ID、搜索词
   - 验证生成的所有URL符合对应平台的格式规范
   - 使用URL解析器验证URL结构
   - **Feature: slay-the-spire-guide-app, Property 9: URL有效性**

10. **属性 10 测试: 本地资源限制**
    - 遍历所有职业类型
    - 验证职业图标使用本地资源路径
    - 生成随机视频和UP主对象
    - 验证视频封面和UP主头像使用远程URL
    - **Feature: slay-the-spire-guide-app, Property 10: 本地资源限制**

11. **属性 11 测试: 远程图片加载超时**
    - 模拟慢速网络环境
    - 生成随机图片URL
    - 验证超过10秒后显示加载失败提示
    - **Feature: slay-the-spire-guide-app, Property 11: 远程图片加载超时**

12. **属性 12 测试: 图片加载失败处理**
    - 生成无效的图片URL
    - 模拟网络错误
    - 验证显示占位图
    - 验证重试选项存在
    - **Feature: slay-the-spire-guide-app, Property 12: 图片加载失败处理**

### 测试工具和框架

- **单元测试**: Vitest（Vite的测试框架）或 Jest
- **属性测试**: fast-check
- **组件测试**: @testing-library/react
- **API模拟**: MSW (Mock Service Worker)
- **覆盖率**: Vitest Coverage 或 Jest Coverage
- **端到端测试**: Playwright 或 Cypress（可选）

### 测试覆盖率目标

- 代码覆盖率: ≥ 80%
- 分支覆盖率: ≥ 75%
- 所有核心业务逻辑: 100%
- 所有正确性属性: 100%（每个属性都有对应的属性测试）

### 持续集成

- 所有测试在每次提交时自动运行
- 属性测试失败时，保存反例以便调试
- 测试失败阻止代码合并
