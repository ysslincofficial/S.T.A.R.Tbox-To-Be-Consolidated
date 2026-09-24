@echo off
setlocal

cd /d "%~dp0"

start "STARTbox API" cmd /k "cd /d "%~dp0" && set PORT=8080 && set NODE_ENV=development && pnpm --filter @workspace/api-server build && pnpm --filter @workspace/api-server start"
start "STARTbox UI" cmd /k "cd /d "%~dp0" && set PORT=3000 && set BASE_PATH=/ && pnpm --filter @workspace/workspace-ui dev"

exit /b 0
