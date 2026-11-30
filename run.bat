@echo off
rem ======================================================================
rem  Heart Rhythm Classifier - start the application on Windows.
rem  This file is ASCII-only on purpose: cmd.exe misreads batch files with
rem  multi-byte (e.g. Cyrillic) characters. The Ukrainian guide is in the
rem  "Instruktsiia" folder.
rem
rem  Step 1. If a ready build exists (dist\index.html), go to step 5.
rem          Node.js and internet are not needed in this case.
rem  Step 2. Check that Node.js 20.19+ or 22.12+ is installed.
rem  Step 3. Install dependencies with "npm ci" if node_modules is missing.
rem  Step 4. Build the application with "npm run build".
rem  Step 5. Start the web server built into Windows PowerShell
rem          (scripts\serve.ps1) and open the application in the browser.
rem
rem  Options:  --rebuild      rebuild the application first
rem            --port 4174    use another port if 4173 is busy
rem            --no-browser   do not open the browser automatically
rem ======================================================================
setlocal
cd /d "%~dp0"

set "PORT=4173"
set "REBUILD=0"
set "BROWSER="

:args
if "%~1"=="" goto args_done
if /i "%~1"=="--rebuild" set "REBUILD=1"
if /i "%~1"=="--no-browser" set "BROWSER=-NoBrowser"
if /i "%~1"=="--port" (
  set "PORT=%~2"
  shift
)
shift
goto args
:args_done

rem --- Step 1: ready build ----------------------------------------------
if "%REBUILD%"=="0" if exist "dist\index.html" goto serve

rem --- Step 2: Node.js ----------------------------------------------------
where node >nul 2>nul
if errorlevel 1 (
  echo [Error] Node.js was not found. Install Node.js 22 LTS or newer from https://nodejs.org
  pause
  exit /b 1
)
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=12)||(a===20&&b>=19)?0:1)"
if errorlevel 1 (
  echo [Error] Node.js 20.19+ or 22.12+ is required. Installed version:
  node -v
  pause
  exit /b 1
)

rem --- Step 3: dependencies -----------------------------------------------
if not exist "node_modules" (
  echo Installing dependencies: npm ci ...
  call npm ci
  if errorlevel 1 (
    echo [Error] Could not install dependencies. Check the internet connection.
    pause
    exit /b 1
  )
)

rem --- Step 4: build ------------------------------------------------------
echo Building the application: npm run build ...
call npm run build
if errorlevel 1 (
  echo [Error] The build failed.
  pause
  exit /b 1
)

rem --- Step 5: start ------------------------------------------------------
:serve
echo Starting the application at http://localhost:%PORT%/
echo To stop it, close this window or press Ctrl+C.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\serve.ps1" -Port %PORT% %BROWSER%
if errorlevel 1 pause
