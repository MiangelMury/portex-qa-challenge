@echo off
REM Ejecuta todos los escenarios individuales de k6 con un solo comando
REM Uso: run-all-scenarios-all.bat

set ENV_FILE=..\..\functional\collections\Portex Bootstrap QA.postman_environment.json

for %%S in (A B C D) do (
    echo Ejecutando escenario %%S ...
    call run-k6-tests.bat --scenario %%S --env-file "%ENV_FILE%"
    if errorlevel 1 (
        echo ❌ Error en el escenario %%S
        exit /b 1
    )
)

echo.
echo Todos los escenarios ejecutados correctamente.
