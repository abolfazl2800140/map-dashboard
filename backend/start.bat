@echo off
echo 🚀 Starting News Intelligence Dashboard Backend...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 18+ first.
    pause
    exit /b 1
)

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo 📦 Installing dependencies...
    npm install
)

REM Check if .env file exists
if not exist ".env" (
    echo ⚙️ Creating .env file from template...
    copy .env.example .env
    echo 📝 Please edit .env file with your configuration before continuing.
    pause
)

REM Build TypeScript
echo 🔨 Building TypeScript...
npm run build

REM Run database migration
echo 🗄️ Running database migration...
npm run db:migrate

REM Ask if user wants to seed database
set /p seed="🌱 Do you want to seed the database with sample data? (y/n): "
if /i "%seed%"=="y" (
    npm run db:seed
)

REM Create logs directory
if not exist "logs" mkdir logs

echo ✅ Setup completed successfully!
echo.
echo 🎯 To start the server:
echo    Development: npm run dev
echo    Production:  npm start
echo.
echo 📚 API Documentation: http://localhost:3001/health
echo 🔗 Default Admin: admin@example.com / admin123
echo 🔗 Default User: user@example.com / user123
pause