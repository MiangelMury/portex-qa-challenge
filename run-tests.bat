@echo off
REM Instalar Newman si no está disponible
echo Verificando Newman...
where newman >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Instalando Newman globalmente...
    npm install -g newman
)

REM Variables por defecto
set COLLECTION_BOOTSTRAP=functional\collections\Portex Bootstrap.postman_collection.json
set COLLECTION_FUNCTIONAL=functional\collections\Portex Functional Base.postman_collection.json
set COLLECTION_CONSISTENCY=functional\collections\Portex Portfolio Consistency.postman_collection.json
set ENVIRONMENT=functional\collections\Portex Bootstrap QA.postman_environment.json
set RESULTS_DIR=reports\newman-results

REM Leer argumentos de línea de comandos
if "%~1"=="" (
    echo.
    echo USO: run-tests.bat [clientId] [clientSecret]
    echo.
    echo EJEMPLOS:
    echo   run-tests.bat my_client_id my_client_secret
    echo   run-tests.bat
    echo.
    set /p CLIENT_ID="Ingresa clientId: "
    set /p CLIENT_SECRET="Ingresa clientSecret: "
) else (
    set CLIENT_ID=%~1
    set CLIENT_SECRET=%~2
)

REM Crear directorio de resultados
if not exist "%RESULTS_DIR%" mkdir "%RESULTS_DIR%"

REM Ejecutar Bootstrap collection
echo.
echo ========================================
echo Ejecutando: Portex Bootstrap
echo ========================================
newman run "%COLLECTION_BOOTSTRAP%" ^
  -e "%ENVIRONMENT%" ^
  --env-var "clientId=%CLIENT_ID%" ^
  --env-var "clientSecret=%CLIENT_SECRET%" ^
  --reporters cli,json,html ^
  --reporter-json-export "%RESULTS_DIR%\bootstrap-results.json" ^
  --reporter-html-export "%RESULTS_DIR%\bootstrap-report.html" ^
  -n 1

REM Ejecutar Functional Base collection
echo.
echo ========================================
echo Ejecutando: Portex Functional Base
echo ========================================
newman run "%COLLECTION_FUNCTIONAL%" ^
  -e "%ENVIRONMENT%" ^
  --env-var "clientId=%CLIENT_ID%" ^
  --env-var "clientSecret=%CLIENT_SECRET%" ^
  --reporters cli,json,html ^
  --reporter-json-export "%RESULTS_DIR%\functional-results.json" ^
  --reporter-html-export "%RESULTS_DIR%\functional-report.html" ^
  -n 1

echo.
echo ========================================
echo Ejecutando: Portex Portfolio Consistency
echo ========================================
newman run "%COLLECTION_CONSISTENCY%" ^
  -e "%ENVIRONMENT%" ^
  --env-var "clientId=%CLIENT_ID%" ^
  --env-var "clientSecret=%CLIENT_SECRET%" ^
  --reporters cli,json,html ^
  --reporter-json-export "%RESULTS_DIR%\portfolio-consistency-results.json" ^
  --reporter-html-export "%RESULTS_DIR%\portfolio-consistency-report.html" ^
  -n 1

echo.
echo ========================================
echo Pruebas completadas!
echo Resultados guardados en: %RESULTS_DIR%
echo ========================================
pause
