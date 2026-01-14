# 杀戮尖塔攻略应用 - 调试指南

本文档提供常见问题的调试方法和解决方案。

---

## 目录

1. [开发环境问题](#1-开发环境问题)
2. [构建问题](#2-构建问题)
3. [运行时错误](#3-运行时错误)
4. [性能问题](#4-性能问题)
5. [网络问题](#5-网络问题)
6. [浏览器兼容性问题](#6-浏览器兼容性问题)
7. [测试问题](#7-测试问题)

---

## 1. 开发环境问题

### 1.1 依赖安装失败

**症状**: `npm install` 失败

**可能原因**:
- Node.js版本不兼容
- npm缓存损坏
- 网络连接问题
- package-lock.json冲突

**解决方案**:
```bash
# 检查Node.js版本 (需要 >= 18.0.0)
node --version

# 清除npm缓存
npm cache clean --force

# 删除node_modules和package-lock.json
rm -rf node_modules package-lock.json

# 重新安装
npm install

# 如果仍然失败，尝试使用yarn
npm install -g yarn
yarn install
```

### 1.2 开发服务器启动失败

**症状**: `npm run dev` 失败

**可能原因**:
- 端口被占用
- Vite配置错误
- 环境变量缺失

**解决方案**:
```bash
# 检查端口占用 (默认5173)
netstat -ano | findstr :5173  # Windows
lsof -i :5173                 # macOS/Linux

# 杀死占用端口的进程
# Windows: taskkill /PID <PID> /F
# macOS/Linux: kill -9 <PID>

# 或者使用不同端口
npm run dev -- --port 3000

# 检查vite.config.ts配置
# 确保没有语法错误
```

---

## 2. 构建问题

### 2.1 构建失败

**症状**: `npm run build` 失败

**可能原因**:
- TypeScript类型错误
- 导入路径错误
- 资源文件缺失
- 内存不足

**解决方案**:
```bash
# 检查TypeScript错误
npm run build

# 查看详细错误信息
npm run build -- --debug

# 增加Node.js内存限制
NODE_OPTIONS=--max-old-space-size=4096 npm run build

# 检查所有导入路径
# 确保大小写正确，特别是在Linux系统上
```

### 2.2 构建产物过大

**症状**: dist文件夹体积过大

**解决方案**:
```bash
# 分析打包体积
npm install -D rollup-plugin-visualizer

# 在vite.config.ts中添加
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    react(),
    visualizer({ open: true })
  ]
});

# 重新构建并查看分析报告
npm run build
```

**优化建议**:
- 检查是否有重复的依赖
- 使用动态导入进行代码分割
- 移除未使用的依赖
- 压缩图片资源
- 启用tree-shaking

---

## 3. 运行时错误

### 3.1 组件渲染错误

**症状**: 页面白屏或组件不显示

**调试步骤**:
1. 打开浏览器开发者工具 (F12)
2. 查看Console标签页的错误信息
3. 检查Network标签页的网络请求
4. 使用React DevTools检查组件树

**常见错误**:

#### 错误: "Cannot read property 'xxx' of undefined"
```typescript
// 问题代码
const VideoCard = ({ video }) => {
  return <div>{video.title}</div>; // video可能为undefined
};

// 解决方案1: 添加可选链
const VideoCard = ({ video }) => {
  return <div>{video?.title}</div>;
};

// 解决方案2: 添加默认值
const VideoCard = ({ video = {} }) => {
  return <div>{video.title || '未知标题'}</div>;
};

// 解决方案3: 添加条件渲染
const VideoCard = ({ video }) => {
  if (!video) return null;
  return <div>{video.title}</div>;
};
```

#### 错误: "Maximum update depth exceeded"
```typescript
// 问题代码: 在渲染中直接调用setState
const Component = () => {
  const [count, setCount] = useState(0);
  setCount(count + 1); // 错误！导致无限循环
  return <div>{count}</div>;
};

// 解决方案: 使用useEffect或事件处理器
const Component = () => {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    setCount(count + 1);
  }, []); // 只在挂载时执行一次
  
  return <div>{count}</div>;
};
```

### 3.2 路由问题

**症状**: 页面跳转失败或404错误

**调试步骤**:
```typescript
// 检查路由配置
// src/router/AppRouter.tsx

// 确保所有路由都已定义
<Routes>
  <Route path="/" element={<HomePage />} />
  <Route path="/wiki" element={<WikiPage />} />
  <Route path="/video" element={<VideoPage />} />
  {/* ... */}
</Routes>

// 检查导航代码
const navigate = useNavigate();
navigate('/wiki'); // 确保路径正确

// 检查URL参数
const [searchParams] = useSearchParams();
const url = searchParams.get('url'); // 确保参数名正确
```

### 3.3 状态管理问题

**症状**: 状态更新不生效或组件不重新渲染

**调试步骤**:
```typescript
// 使用React DevTools查看组件状态
// 确保状态更新是不可变的

// 错误: 直接修改状态
const [videos, setVideos] = useState([]);
videos.push(newVideo); // 错误！
setVideos(videos);

// 正确: 创建新数组
const [videos, setVideos] = useState([]);
setVideos([...videos, newVideo]); // 正确

// 或使用函数式更新
setVideos(prev => [...prev, newVideo]);
```

---

## 4. 性能问题

### 4.1 页面加载慢

**调试步骤**:
1. 打开Chrome DevTools
2. 切换到Performance标签
3. 点击Record按钮
4. 刷新页面
5. 停止录制并分析

**常见问题**:

#### 问题: 首屏加载时间过长
```typescript
// 解决方案1: 使用代码分割
const HomePage = lazy(() => import('./pages/HomePage'));
const WikiPage = lazy(() => import('./pages/WikiPage'));

// 解决方案2: 优化图片加载
<img 
  src={video.cover} 
  loading="lazy"  // 启用浏览器原生懒加载
  alt={video.title}
/>

// 解决方案3: 使用缓存
const cachedData = cacheService.getCachedHotVideos();
if (cachedData) {
  setVideos(cachedData);
  return;
}
```

#### 问题: 组件重复渲染
```typescript
// 使用React DevTools Profiler查看渲染次数

// 解决方案1: 使用React.memo
export const VideoCard = React.memo(({ video, onClick }) => {
  // ...
});

// 解决方案2: 使用useCallback
const handleVideoClick = useCallback((video) => {
  navigate(`/video?url=${video.url}`);
}, [navigate]);

// 解决方案3: 使用useMemo
const sortedVideos = useMemo(() => {
  return videos.sort((a, b) => b.playCount - a.playCount);
}, [videos]);
```

### 4.2 内存泄漏

**症状**: 页面使用时间越长，内存占用越高

**调试步骤**:
1. 打开Chrome DevTools
2. 切换到Memory标签
3. 拍摄堆快照
4. 执行操作
5. 再次拍摄快照
6. 比较两次快照

**常见原因**:
```typescript
// 问题: 未清理的事件监听器
useEffect(() => {
  window.addEventListener('resize', handleResize);
  // 缺少清理函数！
}, []);

// 解决方案: 添加清理函数
useEffect(() => {
  window.addEventListener('resize', handleResize);
  return () => {
    window.removeEventListener('resize', handleResize);
  };
}, []);

// 问题: 未清理的定时器
useEffect(() => {
  const timer = setInterval(() => {
    // ...
  }, 1000);
  // 缺少清理！
}, []);

// 解决方案: 清理定时器
useEffect(() => {
  const timer = setInterval(() => {
    // ...
  }, 1000);
  return () => clearInterval(timer);
}, []);
```

---

## 5. 网络问题

### 5.1 API请求失败

**症状**: 数据加载失败，显示错误信息

**调试步骤**:
1. 打开Network标签
2. 刷新页面
3. 查看失败的请求
4. 检查请求URL、Headers、Response

**常见问题**:

#### 问题: CORS错误
```typescript
// 症状: Access-Control-Allow-Origin错误

// 解决方案1: 配置Vite代理
// vite.config.ts
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'https://api.bilibili.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});

// 解决方案2: 使用JSONP (如果API支持)
// 解决方案3: 后端配置CORS头
```

#### 问题: 请求超时
```typescript
// 配置超时时间
const fetchWithTimeout = async (url, timeout = 10000) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('请求超时');
    }
    throw error;
  }
};
```

### 5.2 图片加载失败

**症状**: 图片显示为占位图或错误图标

**调试步骤**:
```typescript
// 添加错误处理
const [imageError, setImageError] = useState(false);

<img
  src={video.cover}
  onError={() => setImageError(true)}
  onLoad={() => setImageError(false)}
  alt={video.title}
/>

{imageError && (
  <div className="placeholder">
    图片加载失败
  </div>
)}
```

**常见原因**:
- 图片URL无效
- 图片服务器不可访问
- CORS限制
- 图片格式不支持

---

## 6. 浏览器兼容性问题

### 6.1 样式显示异常

**调试步骤**:
1. 使用BrowserStack或类似工具测试
2. 检查CSS前缀
3. 使用Autoprefixer

```bash
# 安装Autoprefixer
npm install -D autoprefixer

# 配置postcss.config.js
module.exports = {
  plugins: {
    autoprefixer: {}
  }
}
```

### 6.2 JavaScript功能失效

**常见问题**:
- 使用了不支持的ES6+特性
- 缺少polyfill

**解决方案**:
```bash
# 配置Babel转译
npm install -D @babel/preset-env

# 或使用Vite的legacy插件
npm install -D @vitejs/plugin-legacy

# vite.config.ts
import legacy from '@vitejs/plugin-legacy';

export default defineConfig({
  plugins: [
    react(),
    legacy({
      targets: ['defaults', 'not IE 11']
    })
  ]
});
```

---

## 7. 测试问题

### 7.1 单元测试失败

**调试步骤**:
```bash
# 运行单个测试文件
npm test -- src/components/VideoCard.test.tsx

# 运行特定测试
npm test -- -t "should render video title"

# 查看详细输出
npm test -- --verbose

# 调试模式
npm test -- --inspect-brk
```

### 7.2 集成测试超时

**症状**: 测试等待组件加载超时

**解决方案**:
```typescript
// 增加超时时间
import { waitFor } from '@testing-library/react';

await waitFor(() => {
  expect(screen.getByText('热门视频')).toBeInTheDocument();
}, { timeout: 5000 }); // 增加到5秒

// 或等待异步加载完成
await waitFor(() => {
  expect(screen.queryByText('加载中...')).not.toBeInTheDocument();
});
```

---

## 8. 常用调试命令

```bash
# 开发模式
npm run dev

# 构建生产版本
npm run build

# 预览生产构建
npm run preview

# 运行测试
npm test

# 运行测试并查看覆盖率
npm test -- --coverage

# 代码检查
npm run lint

# 类型检查
npx tsc --noEmit

# 清理缓存
rm -rf node_modules/.vite
rm -rf dist
```

---

## 9. 调试工具推荐

### 浏览器扩展
- React Developer Tools
- Redux DevTools (如使用Redux)
- Lighthouse
- axe DevTools (可访问性)

### VS Code扩展
- ESLint
- Prettier
- Error Lens
- Import Cost
- GitLens

### 在线工具
- BrowserStack (浏览器测试)
- WebPageTest (性能测试)
- Can I Use (兼容性查询)
- Regex101 (正则表达式测试)

---

## 10. 获取帮助

如果以上方法都无法解决问题:

1. **查看错误日志**: 完整的错误堆栈信息
2. **搜索问题**: Google、Stack Overflow
3. **查看文档**: React、Vite、Ant Design官方文档
4. **提交Issue**: 在项目仓库提交详细的问题报告
5. **寻求帮助**: 在开发者社区提问

---

## 附录: 错误代码对照表

| 错误代码 | 含义 | 解决方案 |
|---------|------|---------|
| ERR_NETWORK | 网络错误 | 检查网络连接 |
| ERR_TIMEOUT | 请求超时 | 增加超时时间或优化API |
| ERR_CORS | 跨域错误 | 配置代理或CORS |
| ERR_404 | 资源未找到 | 检查URL路径 |
| ERR_500 | 服务器错误 | 联系后端开发者 |

---

最后更新: 2026-01-13
