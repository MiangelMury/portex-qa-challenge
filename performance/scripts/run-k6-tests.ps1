param(
    [string]$ClientId,
    [string]$ClientSecret,
    [string]$OfficeId,
    [string]$EnvFile,
    [string]$Scenario
)

# Portex QA - PowerShell Script para ejecutar pruebas de rendimiento k6

$ErrorActionPreference = "Stop"

function Write-Header {
    param([string]$Message)
    Write-Host ""
    Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
    Write-Host "║ $($Message.PadRight(56)) ║" -ForegroundColor Cyan
    Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
    Write-Host ""
}

function Write-Status {
    param(
        [string]$Message,
        [ValidateSet("Success", "Error", "Warning", "Info")]
        [string]$Type = "Info"
    )
    
    $Colors = @{
        "Success" = "Green"
        "Error"   = "Red"
        "Warning" = "Yellow"
        "Info"    = "Cyan"
    }
    $Symbols = @{
        "Success" = "✓"
        "Error"   = "❌"
        "Warning" = "⚠"
        "Info"    = "→"
    }
    
    Write-Host "$($Symbols[$Type]) $Message" -ForegroundColor $Colors[$Type]
}

# Main execution
Write-Header "PORTEX QA - PRUEBAS DE RENDIMIENTO (K6)"

# Si no se proporcionan parámetros, solicita entrada
if (-not $ClientId) {
    Write-Host "Ingrese sus credenciales para ejecutar las pruebas:" -ForegroundColor Cyan
    Write-Host ""
    $ClientId = Read-Host "CLIENT_ID"
}

if (-not $ClientSecret) {
    $SecureSecret = Read-Host "CLIENT_SECRET" -AsSecureString
    $ClientSecret = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
        [Runtime.InteropServices.Marshal]::SecureStringToCoTaskMemory($SecureSecret)
    )
}

if (-not $ClientId -or -not $ClientSecret) {
    Write-Status "CLIENT_ID y CLIENT_SECRET son requeridos" "Error"
    exit 1
}

if (-not $OfficeId) {
    $OfficeIdInput = Read-Host "OFFICE_ID (opcional, presione Enter para omitir)"
    if ($OfficeIdInput) {
        $OfficeId = $OfficeIdInput
    }
}

# Verifica que k6 esté instalado
try {
    $k6Version = & k6 version 2>&1
    Write-Status "k6 detectado: $($k6Version)" "Success"
} catch {
    Write-Status "k6 no está instalado. Instale con: npm install -g k6" "Error"
    exit 1
}

# Verifica que Node.js esté instalado
try {
    $nodeVersion = & node --version 2>&1
    Write-Status "Node.js detectado: $nodeVersion" "Success"
} catch {
    Write-Status "Node.js no está instalado" "Error"
    exit 1
}

# Obtiene la ruta del script
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Push-Location $ScriptDir

Write-Header "INICIANDO SUITE DE PRUEBAS DE RENDIMIENTO"

Write-Host "Timestamp: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -ForegroundColor Gray
Write-Host "Cliente ID: $ClientId" -ForegroundColor Gray
Write-Host "Directorio: $(Get-Location)" -ForegroundColor Gray
Write-Host ""

# Variables de ambiente
$env:CLIENT_ID = $ClientId
$env:CLIENT_SECRET = $ClientSecret
if ($OfficeId) {
    $env:OFFICE_ID = $OfficeId
}

# Ejecuta el script executor
try {
    & node run-all-scenarios.js --client-id $ClientId --client-secret $ClientSecret --office-id $OfficeId
    
    if ($LASTEXITCODE -eq 0) {
        Write-Header "PRUEBAS COMPLETADAS EXITOSAMENTE"
        Write-Status "Resultados guardados en: performance\results\" "Success"
        
        # Intenta abrir los resultados
        $resultsFile = Join-Path (Get-Item "..").FullName "results\portex-performance-results.json"
        if (Test-Path $resultsFile) {
            Write-Status "Abriendo resultados..." "Info"
            Start-Process $resultsFile
        }
    } else {
        Write-Status "Las pruebas finalizaron con errores (código: $LASTEXITCODE)" "Error"
        Pop-Location
        exit $LASTEXITCODE
    }
} catch {
    Write-Status "Error durante la ejecución: $_" "Error"
    Pop-Location
    exit 1
}

# Permite ejecutar con archivo de environment de Postman
if ($EnvFile) {
    Write-Host "Ejecutando con archivo de environment de Postman: $EnvFile" -ForegroundColor Cyan
    node run-all-scenarios.js --env-file $EnvFile
    exit $LASTEXITCODE
}

# Permite ejecutar un escenario específico por nombre o archivo
if ($Scenario) {
    Write-Host "Ejecutando escenario individual: $Scenario" -ForegroundColor Cyan
    node run-all-scenarios.js --scenario $Scenario
    exit $LASTEXITCODE
}

Pop-Location
exit 0
