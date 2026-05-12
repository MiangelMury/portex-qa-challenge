# Script PowerShell para ejecutar colecciones Newman

# Parámetros
param(
    [string]$ClientId = "",
    [string]$ClientSecret = ""
)

# Configuración
$COLLECTION_BOOTSTRAP = "functional\collections\Portex Bootstrap.postman_collection.json"
$COLLECTION_FUNCTIONAL = "functional\collections\Portex Functional Base.postman_collection.json"
$COLLECTION_CONSISTENCY = "functional\collections\Portex Portfolio Consistency.postman_collection.json"
$ENVIRONMENT = "functional\collections\Portex Bootstrap QA.postman_environment.json"
$RESULTS_DIR = "reports\newman-results"

# Si no se proporcionan parámetros, pedirlos interactivamente
if ([string]::IsNullOrEmpty($ClientId) -or [string]::IsNullOrEmpty($ClientSecret)) {
    Write-Host "`n========== INGRESA LAS CREDENCIALES ==========" -ForegroundColor Yellow
    if ([string]::IsNullOrEmpty($ClientId)) {
        $ClientId = Read-Host "Ingresa clientId"
    }
    if ([string]::IsNullOrEmpty($ClientSecret)) {
        $ClientSecret = Read-Host "Ingresa clientSecret" -AsSecureString
        $ClientSecret = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToCoTaskMemUnicode($ClientSecret))
    }
    Write-Host "==========================================`n" -ForegroundColor Yellow
}

# Crear directorio de resultados
if (!(Test-Path -Path $RESULTS_DIR)) {
    New-Item -ItemType Directory -Path $RESULTS_DIR | Out-Null
    Write-Host "Directorio creado: $RESULTS_DIR" -ForegroundColor Green
}

# Verificar si Newman está instalado
$newmanExists = try { newman --version 2>$null } catch { $false }
if (!$newmanExists) {
    Write-Host "Newman no encontrado. Instalando..." -ForegroundColor Yellow
    npm install -g newman
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Ejecutando: Portex Bootstrap" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

newman run $COLLECTION_BOOTSTRAP `
    -e $ENVIRONMENT `
    --env-var "clientId=$ClientId" `
    --env-var "clientSecret=$ClientSecret" `
    --reporters cli,json,html `
    --reporter-json-export "$RESULTS_DIR\bootstrap-results.json" `
    --reporter-html-export "$RESULTS_DIR\bootstrap-report.html" `
    -n 1

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Ejecutando: Portex Functional Base" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

newman run $COLLECTION_FUNCTIONAL `
    -e $ENVIRONMENT `
    --env-var "clientId=$ClientId" `
    --env-var "clientSecret=$ClientSecret" `
    --reporters cli,json,html `
    --reporter-json-export "$RESULTS_DIR\functional-results.json" `
    --reporter-html-export "$RESULTS_DIR\functional-report.html" `
    -n 1

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Ejecutando: Portex Portfolio Consistency" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

newman run $COLLECTION_CONSISTENCY `
    -e $ENVIRONMENT `
    --env-var "clientId=$ClientId" `
    --env-var "clientSecret=$ClientSecret" `
    --reporters cli,json,html `
    --reporter-json-export "$RESULTS_DIR\portfolio-consistency-results.json" `
    --reporter-html-export "$RESULTS_DIR\portfolio-consistency-report.html" `
    -n 1

Write-Host "`n========================================" -ForegroundColor Green
Write-Host "✓ Pruebas completadas!" -ForegroundColor Green
Write-Host "Resultados guardados en: $RESULTS_DIR" -ForegroundColor Green
Write-Host "========================================`n" -ForegroundColor Green

# Mostrar resumen de resultados
if (Test-Path "$RESULTS_DIR\bootstrap-results.json") {
    $bootstrapResults = Get-Content "$RESULTS_DIR\bootstrap-results.json" | ConvertFrom-Json
    Write-Host "Bootstrap - Requests: $($bootstrapResults.run.stats.requests.total) | Passed: $($bootstrapResults.run.stats.assertions.passed)" -ForegroundColor Cyan
}

if (Test-Path "$RESULTS_DIR\functional-results.json") {
    $functionalResults = Get-Content "$RESULTS_DIR\functional-results.json" | ConvertFrom-Json
    Write-Host "Functional - Requests: $($functionalResults.run.stats.requests.total) | Passed: $($functionalResults.run.stats.assertions.passed)" -ForegroundColor Cyan
}
