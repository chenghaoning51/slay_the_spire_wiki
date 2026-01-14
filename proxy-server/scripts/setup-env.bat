@echo off
REM Windows环境配置脚本
REM 用于设置不同环境的配置文件

echo 🔧 环境配置设置工具
echo.

REM 显示可用环境
echo 📋 可用环境:
echo    1) development - 开发环境
echo    2) staging     - 测试环境  
echo    3) production  - 生产环境
echo    4) custom      - 自定义配置
echo.

REM 获取用户选择
if "%1"=="" (
    set /p choice="请选择环境 (1-4): "
) else (
    set choice=%1
)

REM 根据选择设置环境文件
if "%choice%"=="1" (
    set ENV_FILE=.env.example
    set ENV_NAME=开发环境
) else if "%choice%"=="development" (
    set ENV_FILE=.env.example
    set ENV_NAME=开发环境
) else if "%choice%"=="2" (
    set ENV_FILE=.env.staging
    set ENV_NAME=测试环境
) else if "%choice%"=="staging" (
    set ENV_FILE=.env.staging
    set ENV_NAME=测试环境
) else if "%choice%"=="3" (
    set ENV_FILE=.env.production
    set ENV_NAME=生产环境
) else if "%choice%"=="production" (
    set ENV_FILE=.env.production
    set ENV_NAME=生产环境
) else if "%choice%"=="4" (
    set /p ENV_FILE="请输入自定义配置文件名 (例: .env.custom): "
    set ENV_NAME=自定义环境
) else if "%choice%"=="custom" (
    set /p ENV_FILE="请输入自定义配置文件名 (例: .env.custom): "
    set ENV_NAME=自定义环境
) else (
    echo ❌ 无效选择
    pause
    exit /b 1
)

REM 检查源文件是否存在
if not exist "%ENV_FILE%" (
    echo ❌ 配置文件不存在: %ENV_FILE%
    pause
    exit /b 1
)

REM 备份现有.env文件
if exist ".env" (
    set BACKUP_FILE=.env.backup.%date:~0,4%%date:~5,2%%date:~8,2%_%time:~0,2%%time:~3,2%%time:~6,2%
    set BACKUP_FILE=%BACKUP_FILE: =0%
    echo 💾 备份现有配置到: %BACKUP_FILE%
    copy .env "%BACKUP_FILE%" >nul
)

REM 复制配置文件
echo 📋 应用 %ENV_NAME% 配置...
copy "%ENV_FILE%" .env >nul

echo ✅ 配置已应用: %ENV_NAME%
echo.

REM 显示关键配置信息
echo 📋 当前配置摘要:
for /f "tokens=2 delims==" %%a in ('findstr "^NODE_ENV=" .env') do echo    环境: %%a
for /f "tokens=2 delims==" %%a in ('findstr "^PORT=" .env') do echo    端口: %%a
for /f "tokens=2 delims==" %%a in ('findstr "^LOG_LEVEL=" .env') do echo    日志级别: %%a
for /f "tokens=2 delims==" %%a in ('findstr "^CORS_ORIGINS=" .env') do echo    CORS源: %%a

REM 检查是否需要手动配置
echo.
echo ⚠️  请检查以下配置项是否需要修改:

findstr "your-domain.com\|your-production-domain.com" .env >nul 2>&1
if not errorlevel 1 (
    echo    🔸 CORS_ORIGINS: 需要设置实际的前端域名
)

findstr "^ALLOWED_DOMAINS=.*your-domain.com" .env >nul 2>&1
if not errorlevel 1 (
    echo    🔸 ALLOWED_DOMAINS: 需要设置实际的允许域名
)

REM 提供编辑选项
echo.
set /p edit_choice="是否现在编辑配置文件? (y/N): "

if /i "%edit_choice%"=="y" (
    notepad .env
)

REM 验证配置
echo.
echo 🔍 验证配置文件...
node -e "require('./config/index.js'); console.log('✅ 配置验证通过')" 2>nul
if errorlevel 1 (
    echo ❌ 配置文件验证失败，请检查语法
    pause
    exit /b 1
) else (
    echo ✅ 配置文件有效
)

echo.
echo 🎉 环境配置完成！
echo.
echo 📝 下一步操作:
echo    1. 检查配置: type .env
echo    2. 启动服务: scripts\deploy.bat
echo    3. 查看日志: pm2 logs cors-proxy-server
echo.

pause