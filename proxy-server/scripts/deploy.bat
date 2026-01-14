@echo off
REM Windows部署脚本
REM 用于在Windows环境下部署CORS代理服务器

echo 🚀 开始部署 CORS代理服务器...

REM 检查Node.js是否安装
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js未安装，请先安装Node.js 18.x或更高版本
    pause
    exit /b 1
)

REM 检查PM2是否安装
pm2 --version >nul 2>&1
if errorlevel 1 (
    echo 📦 安装PM2进程管理器...
    npm install -g pm2
)

REM 检查当前目录
if not exist "server.js" (
    echo ❌ 请在proxy-server目录下运行此脚本
    pause
    exit /b 1
)

REM 停止现有服务
echo ⏹️  停止现有服务...
pm2 stop cors-proxy-server 2>nul

REM 安装依赖
echo 📦 安装依赖...
npm install

REM 检查环境变量文件
if not exist ".env" (
    if exist ".env.example" (
        echo ⚙️  创建环境变量文件...
        copy .env.example .env
        echo ⚠️  请编辑 .env 文件配置正确的环境变量
        pause
    ) else (
        echo ❌ 未找到环境变量配置文件
        pause
        exit /b 1
    )
)

REM 启动服务
echo 🚀 启动服务...
pm2 start ecosystem.config.js

REM 保存PM2配置
pm2 save

REM 等待服务启动
echo ⏳ 等待服务启动...
timeout /t 5 /nobreak >nul

REM 检查服务状态
pm2 list | findstr "cors-proxy-server.*online" >nul
if errorlevel 1 (
    echo ❌ 服务启动失败
    pm2 logs cors-proxy-server --lines 20
    pause
    exit /b 1
) else (
    echo ✅ 服务启动成功
)

echo.
echo 🎉 部署完成！
echo.
echo 📝 常用命令:
echo    查看状态: pm2 status
echo    查看日志: pm2 logs cors-proxy-server
echo    重启服务: pm2 restart cors-proxy-server
echo    停止服务: pm2 stop cors-proxy-server
echo.

pause