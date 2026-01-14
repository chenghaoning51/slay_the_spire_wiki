#!/bin/bash

# 前端应用生产构建脚本
# 用途: 构建生产版本的前端应用

set -e

echo "=== 前端应用生产构建开始 ==="

# 检查Node.js和npm
if ! command -v node &> /dev/null; then
    echo "错误: Node.js未安装"
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo "错误: npm未安装"
    exit 1
fi

# 检查package.json
if [ ! -f "package.json" ]; then
    echo "错误: 找不到package.json文件"
    echo "请在项目根目录运行此脚本"
    exit 1
fi

# 显示当前环境信息
echo "Node.js版本: $(node --version)"
echo "NPM版本: $(npm --version)"
echo "当前目录: $(pwd)"

# 清理之前的构建
echo "清理之前的构建..."
rm -rf dist/
rm -rf build/

# 创建生产环境配置
echo "创建生产环境配置..."
cat > .env.production << 'EOF'
# 生产环境配置
VITE_USE_MOCK_API=false
VITE_API_PROXY_URL=http://115.29.208.35

# 应用配置
VITE_APP_TITLE=杀戮尖塔指南
VITE_APP_VERSION=1.0.0

# API配置
VITE_API_TIMEOUT=10000
VITE_API_RETRY_ATTEMPTS=3

# 功能开关
VITE_ENABLE_ANALYTICS=false
VITE_ENABLE_DEBUG=false
EOF

echo "生产环境配置已创建:"
cat .env.production

# 安装依赖
echo "安装依赖..."
npm ci --production=false

# 运行类型检查
echo "运行类型检查..."
if npm run type-check 2>/dev/null; then
    echo "✅ 类型检查通过"
else
    echo "⚠️  类型检查失败，继续构建..."
fi

# 运行测试
echo "运行测试..."
if npm run test:run 2>/dev/null; then
    echo "✅ 测试通过"
else
    echo "⚠️  测试失败，继续构建..."
fi

# 构建生产版本
echo "构建生产版本..."
npm run build

# 检查构建结果
if [ ! -d "dist" ]; then
    echo "❌ 构建失败: dist目录不存在"
    exit 1
fi

# 显示构建统计
echo "构建统计:"
echo "- 构建目录: dist/"
echo "- 文件数量: $(find dist -type f | wc -l)"
echo "- 总大小: $(du -sh dist | cut -f1)"

# 列出主要文件
echo ""
echo "主要构建文件:"
ls -la dist/
echo ""
echo "静态资源:"
ls -la dist/assets/ 2>/dev/null || echo "无静态资源目录"

# 验证关键文件
REQUIRED_FILES=("dist/index.html")
for file in "${REQUIRED_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "✅ $file 存在"
    else
        echo "❌ $file 缺失"
        exit 1
    fi
done

# 创建部署包
echo "创建部署包..."
PACKAGE_NAME="frontend-$(date +%Y%m%d-%H%M%S).tar.gz"
cd dist
tar -czf ../$PACKAGE_NAME .
cd ..

echo "部署包已创建: $PACKAGE_NAME"
echo "部署包大小: $(du -sh $PACKAGE_NAME | cut -f1)"

# 生成部署信息
cat > dist/deploy-info.json << EOF
{
  "buildTime": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "version": "$(npm pkg get version | tr -d '"')",
  "gitCommit": "$(git rev-parse HEAD 2>/dev/null || echo 'unknown')",
  "gitBranch": "$(git branch --show-current 2>/dev/null || echo 'unknown')",
  "nodeVersion": "$(node --version)",
  "environment": "production",
  "apiMode": "real",
  "proxyUrl": "http://115.29.208.35"
}
EOF

echo ""
echo "✅ 前端应用构建完成！"
echo ""
echo "构建信息:"
echo "- 构建时间: $(date)"
echo "- 部署包: $PACKAGE_NAME"
echo "- API模式: Real API (通过代理服务器)"
echo "- 代理地址: http://115.29.208.35"
echo ""
echo "下一步:"
echo "1. 上传部署包到服务器或CDN"
echo "2. 解压并配置Web服务器"
echo "3. 测试前端应用功能"

echo "=== 前端应用生产构建完成 ==="