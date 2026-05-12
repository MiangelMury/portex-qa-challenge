@echo off
REM Ejecutar todas las pruebas de rendimiento k6
REM Uso:
REM   run-k6-tests.bat tu_client_id tu_client_secret
REM   run-k6-tests.bat (solicitará entrada interactiva)

setlocal enabledelayedexpansion

REM Obtiene parámetros de línea de comandos o solicita entrada
if "%~1"=="" (
    echo.
    echo ╔════════════════════════════════════════════════════════════╗
    echo ║     PORTEX QA - PRUEBAS DE RENDIMIENTO (K6)               ║
    echo ╚════════════════════════════════════════════════════════════╝
    echo.
    set /p CLIENT_ID="Ingrese CLIENT_ID: "
    set /p CLIENT_SECRET="Ingrese CLIENT_SECRET: "
    set /p OFFICE_ID="Ingrese OFFICE_ID (opcional): "
) else (
    set CLIENT_ID=%~1
    set CLIENT_SECRET=%~2
    set OFFICE_ID=%~3
)

if "!CLIENT_ID!"=="" (
    echo ❌ Error: CLIENT_ID es requerido
    exit /b 1
)

if "!CLIENT_SECRET!"=="" (
    echo ❌ Error: CLIENT_SECRET es requerido
    exit /b 1
)

REM Verifica que k6 esté instalado
k6 version > nul 2>&1
if errorlevel 1 (
    echo ❌ Error: k6 no está instalado
    echo Instale con: npm install -g k6
    exit /b 1
)

REM Verifica que Node.js esté instalado
node --version > nul 2>&1
if errorlevel 1 (
    echo ❌ Error: Node.js no está instalado
    exit /b 1
)

REM Obtiene la ruta del directorio del script
cd /d "%~dp0"

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║          INICIANDO SUITE DE PRUEBAS DE RENDIMIENTO        ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo Timestamp: %date% %time%
echo Cliente ID: !CLIENT_ID!
echo.

REM Establece variables de ambiente
set CLIENT_ID=!CLIENT_ID!
set CLIENT_SECRET=!CLIENT_SECRET!
if not "!OFFICE_ID!"=="" (
    set OFFICE_ID=!OFFICE_ID!
)

REM Ejecuta el script executor
node run-all-scenarios.js --client-id "!CLIENT_ID!" --client-secret "!CLIENT_SECRET!" --office-id "!OFFICE_ID!"

if errorlevel 1 (
    echo ❌ Las pruebas finalizaron con errores
    exit /b 1
)

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║              PRUEBAS COMPLETADAS EXITOSAMENTE             ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo Resultados guardados en: performance\results\
echo.

REM Abre el reporte si existe
if exist "..\results\portex-performance-results.json" (
    echo ✓ Abriendo resultados...
    start "" "..\results\portex-performance-results.json"
)

REM Permite ejecutar con archivo de environment de Postman
REM Uso: run-k6-tests.bat --env-file path\to\env.json
if "%~1"=="--env-file" (
    set POSTMAN_ENV_FILE=%~2
    node run-all-scenarios.js --env-file "%POSTMAN_ENV_FILE%"
    goto :eof
)

REM Permite ejecutar con archivo de environment de Postman (opción larga)
if "%~1"=="--postman-env-file" (
    set POSTMAN_ENV_FILE=%~2
    node run-all-scenarios.js --env-file "%POSTMAN_ENV_FILE%"
    goto :eof
)

REM Permite ejecutar un escenario específico por nombre o archivo
REM Uso: run-k6-tests.bat --scenario A
REM      run-k6-tests.bat --scenario scenario-b-spike.js
if "%~1"=="--scenario" (
    set SCENARIO=%~2
    node run-all-scenarios.js --scenario "%SCENARIO%"
    goto :eof
)

endlocal
exit /b 0
