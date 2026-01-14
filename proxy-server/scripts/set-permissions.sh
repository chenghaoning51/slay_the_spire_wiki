#!/bin/bash

# 设置脚本执行权限
# 在Linux服务器上运行此脚本

echo "设置脚本执行权限..."

chmod +x /opt/cors-proxy/scripts/*.sh
chmod +x /opt/cors-proxy/scripts/set-permissions.sh

echo "权限设置完成"
ls -la /opt/cors-proxy/scripts/