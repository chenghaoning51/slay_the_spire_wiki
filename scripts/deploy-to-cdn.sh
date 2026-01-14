#!/bin/bash

# 前端应用CDN部署脚本
# 用途: 将前端应用部署到CDN（如阿里云OSS）

set -e

echo "=== 前端应用CDN部署开始 ==="

# 配置变量（需要根据实际情况修改）
CDN_TYPE=${1:-"oss"}  # oss, s3, local
OSS_BUCKET="your-bucket-name"
OSS_REGION="oss-cn-hangzhou"
OSS_ENDPOINT="https://oss-cn-hangzhou.aliyuncs.com"

# 检查构建文件
if [ ! -d "dist" ]; then
    echo "错误: 找不到构建目录 dist/"
    echo "请先运行构建脚本: ./scripts/build-production.sh"
    exit 1
fi

case $CDN_TYPE in
    "oss")
        echo "部署到阿里云OSS..."
        deploy_to_oss
        ;;
    "s3")
        echo "部署到AWS S3..."
        deploy_to_s3
        ;;
    "local")
        echo "部署到本地服务器..."
        deploy_to_local
        ;;
    *)
        echo "使用方法: $0 [oss|s3|local]"
        echo "  oss   - 部署到阿里云OSS"
        echo "  s3    - 部署到AWS S3"
        echo "  local - 部署到本地服务器"
        exit 1
        ;;
esac

function deploy_to_oss() {
    # 检查阿里云CLI
    if ! command -v ossutil &> /dev/null; then
        echo "错误: 阿里云OSS工具未安装"
        echo "请安装ossutil: https://help.aliyun.com/document_detail/120075.html"
        exit 1
    fi

    # 检查配置
    if ! ossutil config --language=EN 2>/dev/null | grep -q "AccessKeyId"; then
        echo "错误: OSS配置未完成"
        echo "请运行: ossutil config"
        exit 1
    fi

    echo "上传文件到OSS..."
    
    # 上传所有文件
    ossutil cp -r dist/ oss://$OSS_BUCKET/ \
        --update \
        --parallel 10 \
        --part-size 10485760

    # 设置静态资源缓存
    echo "设置缓存策略..."
    
    # JS/CSS文件缓存1年
    ossutil set-meta oss://$OSS_BUCKET/ \
        --include "*.js" \
        --include "*.css" \
        --meta "Cache-Control:public, max-age=31536000, immutable"

    # 图片文件缓存1年
    ossutil set-meta oss://$OSS_BUCKET/ \
        --include "*.png" \
        --include "*.jpg" \
        --include "*.jpeg" \
        --include "*.gif" \
        --include "*.svg" \
        --include "*.ico" \
        --meta "Cache-Control:public, max-age=31536000"

    # HTML文件不缓存
    ossutil set-meta oss://$OSS_BUCKET/ \
        --include "*.html" \
        --meta "Cache-Control:no-cache, no-store, must-revalidate"

    # 设置MIME类型
    ossutil set-meta oss://$OSS_BUCKET/index.html \
        --meta "Content-Type:text/html; charset=utf-8"

    echo "✅ OSS部署完成"
    echo "访问地址: https://$OSS_BUCKET.$OSS_REGION.aliyuncs.com/"
}

function deploy_to_s3() {
    # 检查AWS CLI
    if ! command -v aws &> /dev/null; then
        echo "错误: AWS CLI未安装"
        echo "请安装AWS CLI: https://aws.amazon.com/cli/"
        exit 1
    fi

    # 检查配置
    if ! aws sts get-caller-identity &> /dev/null; then
        echo "错误: AWS配置未完成"
        echo "请运行: aws configure"
        exit 1
    fi

    S3_BUCKET=${S3_BUCKET:-"your-s3-bucket"}
    
    echo "上传文件到S3..."
    
    # 上传所有文件
    aws s3 sync dist/ s3://$S3_BUCKET/ \
        --delete \
        --exact-timestamps

    # 设置缓存策略
    echo "设置缓存策略..."
    
    # JS/CSS文件缓存1年
    aws s3 cp s3://$S3_BUCKET/ s3://$S3_BUCKET/ \
        --recursive \
        --exclude "*" \
        --include "*.js" \
        --include "*.css" \
        --metadata-directive REPLACE \
        --cache-control "public, max-age=31536000, immutable"

    # HTML文件不缓存
    aws s3 cp s3://$S3_BUCKET/ s3://$S3_BUCKET/ \
        --recursive \
        --exclude "*" \
        --include "*.html" \
        --metadata-directive REPLACE \
        --cache-control "no-cache, no-store, must-revalidate" \
        --content-type "text/html; charset=utf-8"

    echo "✅ S3部署完成"
    echo "访问地址: https://$S3_BUCKET.s3.amazonaws.com/"
}

function deploy_to_local() {
    echo "使用本地服务器部署脚本..."
    ./scripts/deploy-frontend.sh
}

# 生成部署报告
function generate_deploy_report() {
    cat > deploy-report.json << EOF
{
  "deployTime": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "deployType": "$CDN_TYPE",
  "version": "$(npm pkg get version | tr -d '"')",
  "gitCommit": "$(git rev-parse HEAD 2>/dev/null || echo 'unknown')",
  "buildSize": "$(du -sh dist | cut -f1)",
  "fileCount": $(find dist -type f | wc -l),
  "environment": "production",
  "apiMode": "real",
  "proxyUrl": "http://115.29.208.35"
}
EOF

    echo ""
    echo "部署报告已生成: deploy-report.json"
    cat deploy-report.json
}

# 验证部署
function verify_deployment() {
    echo ""
    echo "验证部署..."
    
    case $CDN_TYPE in
        "oss")
            TEST_URL="https://$OSS_BUCKET.$OSS_REGION.aliyuncs.com/"
            ;;
        "s3")
            TEST_URL="https://$S3_BUCKET.s3.amazonaws.com/"
            ;;
        "local")
            TEST_URL="http://115.29.208.35/"
            ;;
    esac

    if curl -f -s "$TEST_URL" > /dev/null; then
        echo "✅ 部署验证成功"
        echo "访问地址: $TEST_URL"
    else
        echo "⚠️  部署验证失败，请检查配置"
    fi
}

# 执行部署
case $CDN_TYPE in
    "oss")
        deploy_to_oss
        ;;
    "s3")
        deploy_to_s3
        ;;
    "local")
        deploy_to_local
        ;;
esac

# 生成报告和验证
generate_deploy_report
verify_deployment

echo ""
echo "✅ CDN部署完成！"
echo ""
echo "后续步骤:"
echo "1. 配置CDN域名（如果使用自定义域名）"
echo "2. 配置HTTPS证书"
echo "3. 测试前端应用功能"
echo "4. 更新DNS记录（如果需要）"

echo "=== 前端应用CDN部署完成 ==="