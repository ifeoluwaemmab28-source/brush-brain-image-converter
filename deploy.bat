@echo off
echo 🚀 Deploying Brush Brain to Vercel...
echo.

REM Check if Vercel CLI is installed
vercel --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Installing Vercel CLI...
    npm install -g vercel
    echo.
)

REM Check if user is logged in to Vercel
echo Checking Vercel login status...
vercel whoami >nul 2>&1
if %errorlevel% neq 0 (
    echo Please login to Vercel:
    vercel login
    echo.
)

REM Build the project
echo Building project...
npm run build
if %errorlevel% neq 0 (
    echo ❌ Build failed! Please fix the errors and try again.
    pause
    exit /b 1
)
echo ✅ Build completed successfully!
echo.

REM Deploy to Vercel
echo Deploying to Vercel...
vercel --prod
if %errorlevel% neq 0 (
    echo ❌ Deployment failed! Please check the errors above.
    pause
    exit /b 1
)

echo.
echo ✅ Deployment completed successfully!
echo.
echo 🌐 Your app should now be live on Vercel!
echo.
echo 📋 Next steps:
echo 1. Go to your Vercel dashboard
echo 2. Find your project and go to Settings ^> Environment Variables
echo 3. Add these variables:
echo    - MONGODB_URI (your MongoDB Atlas connection string)
echo    - JWT_SECRET (generate a secure random string)
echo    - JWT_EXPIRE (use: 7d)
echo    - FREE_CONVERSIONS_LIMIT (use: 10)
echo    - PREMIUM_CONVERSIONS_LIMIT (use: 1000)
echo.
echo 🔗 Test your deployment:
echo - Frontend: https://your-app-name.vercel.app
echo - API Health: https://your-app-name.vercel.app/api/health
echo.
pause