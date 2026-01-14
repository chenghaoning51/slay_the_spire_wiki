# 实施计划: 杀戮尖塔攻略软件

## 概述

本实施计划将杀戮尖塔攻略软件的设计转化为一系列增量开发任务。应用基于React开发，采用TypeScript语言，使用Vite作为构建工具。应用将在本地开发，后期部署到服务器上并通过域名访问。实施过程将按照模块化方式进行，确保每个步骤都能构建在前一步的基础上，最终形成完整的功能应用。

## 当前状态

- ✅ 四个职业icon图标已存在于 `image/` 目录
- ⏳ 项目尚未初始化，需要从零开始搭建

## 任务列表

- [x] 1. 项目初始化和基础架构搭建
  - 使用Vite创建React + TypeScript项目
  - 配置TypeScript环境（tsconfig.json）
  - 安装核心依赖：React Router、Axios、Ant Design（或Material-UI）
  - 安装测试框架：Vitest、@testing-library/react、fast-check、msw
  - 创建项目目录结构：src/pages、src/components、src/services、src/models、src/utils、src/assets
  - 将 `image/` 目录中的四个职业icon移动到 `src/assets/characters/` 目录
  - 配置Vite代理解决跨域问题（如需要）
  - 创建基础的App.tsx和main.tsx入口文件
  - _需求: 所有需求的基础_

- [x] 2. 定义数据模型和类型
  - [x] 2.1 创建核心数据模型接口
    - 定义Video、Uploader、Character、SearchResult接口
    - 定义CharacterType枚举
    - 创建 `models/index.ts` 导出所有类型6
    - _需求: 1.1, 2.1, 3.1, 4.1_

  - [x] 2.2 为数据模型编写属性测试

    - **属性 10: 本地资源限制**
    - **验证: 需求 9.1, 9.2, 9.3**

- [-] 3. 实现服务层
  - [x] 3.1 实现WikiService
    - 创建 `services/WikiService.ts`
    - 实现 `searchWiki()` 方法：构造Wiki URL
    - 实现 `getWikiUrl()` 方法：返回格式化的Wiki URL
    - _需求: 1.1, 1.4_

  - [x] 3.2 为WikiService编写属性测试

    - **属性 1: 搜索URL生成正确性**
    - **验证: 需求 1.1, 1.4**

  - [x] 3.3 实现BilibiliAPI
    - 创建 `services/BilibiliAPI.ts`
    - 实现 `searchVideos()` 方法：调用B站搜索API
    - 实现 `getUploaderInfo()` 方法：获取UP主信息
    - 实现 `getVideoInfo()` 方法：获取视频详情
    - 添加错误处理和重试逻辑
    - _需求: 2.1, 2.3, 3.1, 3.2, 4.3_

  - [x] 3.4 为BilibiliAPI编写单元测试

    - 测试API调用成功场景
    - 测试API调用失败场景
    - 使用MSW模拟API响应
    - _需求: 2.4, 3.4_

  - [x] 3.5 实现VideoService
    - 创建 `services/VideoService.ts`
    - 实现 `getHotVideos()` 方法：获取热门视频
    - 实现 `getCharacterVideos()` 方法：获取职业攻略视频
    - 实现 `getVideoUrl()` 方法：生成B站视频URL
    - _需求: 2.1, 2.3, 4.3_

  - [x] 3.6 为VideoService编写属性测试

    - **属性 4: 视频点击导航**
    - **验证: 需求 2.3, 4.3**
    - **属性 9: URL有效性**（视频URL部分）
    - **验证: 需求 8.4**

  - [x] 3.7 实现UploaderService
    - 创建 `services/UploaderService.ts`
    - 实现 `getRecommendedUploaders()` 方法：获取推荐UP主
    - 实现 `getUploaderUrl()` 方法：生成B站个人主页URL
    - _需求: 3.1, 3.2_

  - [x] 3.8 为UploaderService编写属性测试

    - **属性 5: UP主点击导航**
    - **验证: 需求 3.2**
    - **属性 9: URL有效性**（UP主URL部分）
    - **验证: 需求 8.4**

- [x] 4. 检查点 - 确保所有服务层测试通过
  - 确保所有测试通过，如有问题请询问用户。

- [x] 5. 实现基础UI组件
  - [x] 5.1 创建SearchBar组件
    - 创建 `components/SearchBar.tsx`
    - 实现搜索输入框和提交按钮
    - 实现输入验证：拒绝空白字符串
    - 添加搜索图标和样式
    - _需求: 1.1, 1.2, 1.3_

  - [x] 5.2 为SearchBar编写属性测试

    - **属性 2: 空输入验证**
    - **验证: 需求 1.3**

  - [x] 5.3 为SearchBar编写单元测试

    - 测试搜索栏显示在正确位置
    - 测试提交有效搜索词
    - _需求: 1.2_

  - [x] 5.4 创建VideoCard组件
    - 创建 `components/VideoCard.tsx`
    - 显示视频封面、标题、作者、播放次数
    - 使用img标签加载远程封面图片（Web环境）
    - 实现点击事件处理
    - 添加占位图和错误处理
    - _需求: 2.1, 2.3, 9.2, 9.4_

  - [x] 5.5 为VideoCard编写属性测试

    - **属性 12: 图片加载失败处理**
    - **验证: 需求 9.4**

  - [x] 5.6 创建VideoCarousel组件
    - 创建 `components/VideoCarousel.tsx`
    - 使用CSS或UI库实现横向滑动（Web环境）
    - 支持分页指示器
    - 渲染VideoCard列表
    - _需求: 2.1, 2.2_

  - [x] 5.7 为VideoCarousel编写属性测试

    - **属性 3: 视频列表滑动功能**
    - **验证: 需求 2.2**

  - [x] 5.8 创建UploaderCard组件
    - 创建 `components/UploaderCard.tsx`
    - 显示UP主头像和名字
    - 使用img标签加载远程头像（Web环境）
    - 实现点击事件处理
    - 添加占位图和错误处理
    - _需求: 3.1, 3.2, 9.3, 9.4_

  - [x] 5.9 创建CharacterSelector组件
    - 创建 `components/CharacterSelector.tsx`
    - 显示四个职业的本地icon图标（从assets/characters/加载）
    - 实现职业选择和高亮显示
    - 添加职业名称标签
    - _需求: 4.1, 4.2, 9.1_
    - _注意: 职业图标已存在于image/目录，需要移动到src/assets/characters/_

  - [x] 5.10 为CharacterSelector编写属性测试

    - **属性 6: 职业选择和视频更新**
    - **验证: 需求 4.2, 4.4**

  - [x] 5.11 为CharacterSelector编写单元测试

    - 测试显示四个职业图标
    - 测试职业图标使用本地资源
    - _需求: 4.1, 9.1_

- [x] 6. 实现缓存和数据持久化
  - [x] 6.1 创建CacheService
    - 创建 `services/CacheService.ts`
    - 实现基于LocalStorage的缓存读写
    - 实现缓存过期机制（热门视频30分钟，其他1小时）
    - 实现搜索历史管理（最多20条）
    - _需求: 所有需求（性能优化）_

  - [x] 6.2 为CacheService编写单元测试

    - 测试缓存写入和读取
    - 测试缓存过期
    - 测试搜索历史限制

- [x] 7. 实现主页面
  - [x] 7.1 创建HomePage
    - 创建 `pages/HomePage.tsx`
    - 集成SearchBar组件（顶部）
    - 集成VideoCarousel组件（热门视频）
    - 集成UploaderCard列表（UP主推荐）
    - 集成CharacterSelector和职业视频列表（底部）
    - 实现响应式布局（支持桌面、平板、手机）
    - 添加加载状态和错误处理
    - _需求: 1.2, 2.1, 3.1, 4.1, 7.1, 7.4_

  - [x] 7.2 为HomePage编写单元测试

    - 测试主页布局顺序正确
    - 测试所有组件正确渲染
    - 测试空数据状态显示
    - 测试响应式布局
    - _需求: 7.1, 7.4_

  - [x] 7.3 实现HomePage数据加载逻辑
    - 实现 `loadHotVideos()` 方法
    - 实现 `loadRecommendedUploaders()` 方法
    - 实现 `loadCharacterVideos()` 方法
    - 集成CacheService
    - 添加刷新功能
    - _需求: 2.1, 3.1, 4.1_

  - [x] 7.4 为HomePage数据加载编写单元测试

    - 测试数据加载成功
    - 测试数据加载失败显示错误
    - 测试缓存使用
    - _需求: 2.4, 3.4_

- [x] 8. 检查点 - 确保主页功能完整
  - 确保所有测试通过，如有问题请询问用户。

- [x] 9. 实现搜索和Wiki展示页面
  - [x] 9.1 创建WikiPage
    - 创建 `pages/WikiPage.tsx`
    - 使用iframe加载Wiki页面或打开新标签页
    - 实现加载进度指示器
    - 实现错误处理和重试
    - 添加返回按钮
    - _需求: 1.4, 8.2, 8.3_

  - [x] 9.2 为WikiPage编写单元测试

    - 测试iframe正确加载URL或新标签页打开
    - 测试加载失败显示错误和重试选项
    - _需求: 8.3_

  - [x] 9.3 为WikiPage编写属性测试

    - **属性 8: 外部内容加载失败处理**
    - **验证: 需求 8.3**

- [ ] 10. 实现视频播放页面
  - [x] 10.1 创建VideoPage
    - 创建 `pages/VideoPage.tsx`
    - 使用iframe嵌入B站视频页面
    - 实现响应式视频播放器
    - 实现加载进度指示器
    - 实现错误处理和重试
    - _需求: 2.3, 4.3, 8.1, 8.3_

  - [x] 10.2 为VideoPage编写单元测试

    - 测试iframe正确加载视频URL
    - 测试加载失败显示错误和重试选项
    - _需求: 8.3_

- [x] 11. 实现UP主页面
  - [x] 11.1 创建UploaderPage
    - 创建 `pages/UploaderPage.tsx`
    - 使用iframe加载B站个人主页或打开新标签页
    - 实现加载进度指示器
    - 实现错误处理和重试
    - 添加返回按钮
    - _需求: 3.2, 8.3_

  - [x] 11.2 为UploaderPage编写单元测试

    - 测试iframe正确加载UP主URL或新标签页打开
    - 测试加载失败显示错误和重试选项
    - _需求: 8.3_

- [x] 12. 实现游戏机制介绍页面
  - [x] 12.1 创建MechanicsPage
    - 创建 `pages/MechanicsPage.tsx`
    - 创建机制分类列表（卡牌、遗物、药水、敌人、能力、事件）
    - 为每个分类创建详细说明页面
    - 实现专业术语高亮和链接
    - 添加导航和返回功能
    - _需求: 6.1, 6.2, 6.3_

  - [x] 12.2 为MechanicsPage编写单元测试

    - 测试机制分类显示
    - 测试导航功能
    - _需求: 6.1_

  - [x] 12.3 为MechanicsPage编写属性测试

    - **属性 7: 专业术语链接**
    - **验证: 需求 6.3**

- [x] 13. 实现游戏下载页面
  - [x] 13.1 创建DownloadPage
    - 创建 `pages/DownloadPage.tsx`
    - 显示Steam购买链接
    - 添加清晰的说明文字（这是购买链接）
    - 实现打开外部链接功能
    - 添加游戏介绍和截图
    - _需求: 5.1, 5.2, 5.3_

  - [x] 13.2 为DownloadPage编写单元测试

    - 测试Steam链接存在
    - 测试说明文字正确
    - 测试点击打开外部链接
    - _需求: 5.1, 5.2, 5.3_

- [x] 14. 实现路由系统
  - [x] 14.1 配置React Router
    - 创建 `router/AppRouter.tsx`
    - 配置路由：Home、Wiki、Video、Uploader、Mechanics、Download
    - 配置路由参数类型
    - 添加导航菜单或侧边栏
    - _需求: 所有需求（路由基础）_

  - [x] 14.2 集成路由到各个页面
    - 在HomePage中添加路由导航逻辑
    - 实现搜索跳转到WikiPage
    - 实现视频点击跳转到VideoPage
    - 实现UP主点击跳转到UploaderPage
    - 添加顶部导航栏（主页、机制介绍、下载）
    - _需求: 1.1, 2.3, 3.2, 4.3_

- [x] 15. 实现错误处理和用户反馈
  - [x] 15.1 创建ErrorHandler工具
    - 创建 `utils/ErrorHandler.ts`
    - 实现 `handleNetworkError()` 方法
    - 实现 `handleAPIError()` 方法
    - 实现 `showErrorMessage()` 方法（使用Toast或Alert）
    - 实现 `retryRequest()` 方法（最多3次重试）
    - _需求: 2.4, 3.4, 8.3_

  - [x] 15.2 为ErrorHandler编写单元测试

    - 测试各种错误类型处理
    - 测试重试逻辑
    - _需求: 8.3_

- [x] 16. 实现图片加载优化
  - [x] 16.1 配置图片懒加载
    - 使用Intersection Observer API实现懒加载
    - 配置浏览器缓存策略
    - 配置加载超时（10秒）
    - 配置失败重试（最多3次）
    - _需求: 9.4, 9.5, 9.6_

  - [x] 16.2 创建ImageLoader组件
    - 创建 `components/ImageLoader.tsx`
    - 封装img标签并添加懒加载
    - 实现占位图显示
    - 实现加载失败显示错误图
    - 实现重试功能
    - _需求: 9.4, 9.6_

  - [x] 16.3 为ImageLoader编写属性测试

    - **属性 11: 远程图片加载超时**
    - **验证: 需求 9.6**
    - **属性 12: 图片加载失败处理**
    - **验证: 需求 9.4**

- [x] 17. 检查点 - 确保所有功能完整
  - 确保所有测试通过，如有问题请询问用户。

- [-] 18. 集成和端到端测试
  - [x] 18.1 编写集成测试

    - 测试从主页搜索到Wiki页面的完整流程
    - 测试从主页点击视频到视频播放的完整流程
    - 测试从主页点击UP主到个人主页的完整流程
    - 测试职业切换和视频加载的完整流程
    - _需求: 所有需求_

  - [ ] 18.2 编写端到端测试（可选）

    - 使用Playwright或Cypress编写E2E测试
    - 测试完整的用户流程
    - _需求: 所有需求_

- [x] 19. 性能优化和最终调整
  - [x] 19.1 优化应用性能
    - 使用React.memo优化组件渲染
    - 使用useMemo和useCallback优化计算和回调
    - 实现代码分割（Code Splitting）
    - 实现图片懒加载
    - 优化打包体积
    - _需求: 所有需求（性能优化）_

  - [x] 19.2 添加应用图标和SEO优化
    - 设计并添加favicon
    - 配置meta标签（title、description、keywords）
    - 添加Open Graph标签（社交媒体分享）
    - _需求: 所有需求（用户体验）_

  - [x] 19.3 最终测试和调试
    - 在不同浏览器上测试（Chrome、Firefox、Safari、Edge）
    - 测试不同屏幕尺寸的适配（桌面、平板、手机）
    - 测试网络异常情况
    - 修复发现的问题
    - _需求: 所有需求_

- [ ] 20. 部署准备
  - [ ] 20.1 配置生产环境构建
    - 配置Vite生产环境构建
    - 优化资源压缩和缓存策略
    - 配置环境变量
    - _需求: 所有需求_

  - [ ] 20.2 准备部署文档
    - 编写部署说明文档
    - 配置Nginx配置示例
    - 说明域名配置步骤
    - _需求: 所有需求_

- [ ] 21. 最终检查点 - 确保应用可以部署
  - 确保所有测试通过，应用在各浏览器上运行正常，构建产物可以部署，如有问题请询问用户。

## 注意事项

- 标记为 `*` 的任务是可选的，可以跳过以加快MVP开发
- 每个任务都引用了具体的需求以便追溯
- 检查点确保增量验证
- 属性测试验证通用正确性属性
- 单元测试验证特定示例和边缘情况
