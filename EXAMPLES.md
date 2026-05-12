# Ejemplos de Ejecución con Newman

## ⚡ Inicio Rápido

### CMD - Con Credenciales
```bash
run-tests.bat your_client_id your_client_secret
```

### PowerShell - Con Credenciales
```powershell
.\run-tests.ps1 -ClientId "your_client_id" -ClientSecret "your_client_secret"
```

---

## 📋 Ejemplos Detallados

### Ejemplo 1: Ejecutar ambas colecciones (CMD)

```bash
REM Sin parámetros (pedirá entrada)
run-tests.bat

REM Con parámetros en línea
run-tests.bat my_client_id my_client_secret
```

### Ejemplo 2: Ejecutar ambas colecciones (PowerShell)

```powershell
# Sin parámetros (pedirá entrada, con contraseña oculta)
.\run-tests.ps1

# Con parámetros nombrados
.\run-tests.ps1 -ClientId "my_client_id" -ClientSecret "my_client_secret"

# Con parámetros posicionales
.\run-tests.ps1 "my_client_id" "my_client_secret"
```

### Ejemplo 3: Solo Bootstrap Collection

```bash
# CMD
newman run "functional\collections\Portex Bootstrap.postman_collection.json" ^
  -e "functional\collections\Portex Bootstrap QA.postman_environment.json" ^
  --env-var "clientId=my_client_id" ^
  --env-var "clientSecret=my_client_secret" ^
  --reporters cli,json ^
  --reporter-json-export "reports\newman-results\bootstrap.json"
```

```powershell
# PowerShell
newman run "functional\collections\Portex Bootstrap.postman_collection.json" `
  -e "functional\collections\Portex Bootstrap QA.postman_environment.json" `
  --env-var "clientId=my_client_id" `
  --env-var "clientSecret=my_client_secret" `
  --reporters cli,json `
  --reporter-json-export "reports\newman-results\bootstrap.json"
```

### Ejemplo 4: Solo Functional Collection

```bash
# CMD
newman run "functional\collections\Portex Functional Base.postman_collection.json" ^
  -e "functional\collections\Portex Bootstrap QA.postman_environment.json" ^
  --env-var "clientId=my_client_id" ^
  --env-var "clientSecret=my_client_secret" ^
  --reporters cli,json ^
  --reporter-json-export "reports\newman-results\functional.json"
```

```powershell
# PowerShell
newman run "functional\collections\Portex Functional Base.postman_collection.json" `
  -e "functional\collections\Portex Bootstrap QA.postman_environment.json" `
  --env-var "clientId=my_client_id" `
  --env-var "clientSecret=my_client_secret" `
  --reporters cli,json `
  --reporter-json-export "reports\newman-results\functional.json"
```

### Ejemplo 5: Con Multiple Iteraciones

```bash
# CMD - Ejecutar 3 veces
newman run "functional\collections\Portex Bootstrap.postman_collection.json" ^
  -e "functional\collections\Portex Bootstrap QA.postman_environment.json" ^
  --env-var "clientId=my_client_id" ^
  --env-var "clientSecret=my_client_secret" ^
  -n 3
```

```powershell
# PowerShell - Ejecutar 3 veces
newman run "functional\collections\Portex Bootstrap.postman_collection.json" `
  -e "functional\collections\Portex Bootstrap QA.postman_environment.json" `
  --env-var "clientId=my_client_id" `
  --env-var "clientSecret=my_client_secret" `
  -n 3
```

### Ejemplo 6: Con Timeout Personalizado

```bash
# CMD - Timeout de 5 segundos por request
newman run "functional\collections\Portex Bootstrap.postman_collection.json" ^
  -e "functional\collections\Portex Bootstrap QA.postman_environment.json" ^
  --env-var "clientId=my_client_id" ^
  --env-var "clientSecret=my_client_secret" ^
  --timeout-request 5000
```

```powershell
# PowerShell - Timeout de 5 segundos por request
newman run "functional\collections\Portex Bootstrap.postman_collection.json" `
  -e "functional\collections\Portex Bootstrap QA.postman_environment.json" `
  --env-var "clientId=my_client_id" `
  --env-var "clientSecret=my_client_secret" `
  --timeout-request 5000
```

### Ejemplo 7: Usar Variables de Entorno del Sistema

```bash
REM CMD - Configurar variables de entorno
set CLIENT_ID=my_client_id
set CLIENT_SECRET=my_client_secret

REM Luego ejecutar
newman run "functional\collections\Portex Bootstrap.postman_collection.json" ^
  -e "functional\collections\Portex Bootstrap QA.postman_environment.json" ^
  --env-var "clientId=%CLIENT_ID%" ^
  --env-var "clientSecret=%CLIENT_SECRET%"
```

```powershell
# PowerShell - Configurar y ejecutar
$env:CLIENT_ID = "my_client_id"
$env:CLIENT_SECRET = "my_client_secret"

newman run "functional\collections\Portex Bootstrap.postman_collection.json" `
  -e "functional\collections\Portex Bootstrap QA.postman_environment.json" `
  --env-var "clientId=$env:CLIENT_ID" `
  --env-var "clientSecret=$env:CLIENT_SECRET"
```

---

## 🎯 Reportes

Todos los reportes se guardan en: `reports\newman-results\`

### Ver Resultados JSON

```bash
# CMD
type reports\newman-results\bootstrap-results.json

# PowerShell
Get-Content reports\newman-results\bootstrap-results.json | ConvertFrom-Json | Format-List
```

### Extraer Resumen

```powershell
$results = Get-Content "reports\newman-results\bootstrap-results.json" | ConvertFrom-Json
Write-Host "Total Requests: $($results.run.stats.requests.total)"
Write-Host "Passed: $($results.run.stats.assertions.passed)"
Write-Host "Failed: $($results.run.stats.assertions.failed)"
```

---

## ⚠️ Solución de Problemas

### Error: "clientId o clientSecret incorrecto"
```bash
# Verificar credenciales en Keycloak
# Asegúrate de que las credenciales sean correctas
run-tests.bat correcto_client_id correcto_client_secret
```

### Error: "Connection refused"
```bash
# Verificar conectividad a la API
ping portex-api-qa.infosel.com
```

### Error: "Newman not found"
```bash
# Instalar Newman globalmente
npm install -g newman

# O instalar localmente
npm install newman
```

### Ver logs detallados
```bash
# CMD - con output detallado
newman run "functional\collections\Portex Bootstrap.postman_collection.json" ^
  -e "functional\collections\Portex Bootstrap QA.postman_environment.json" ^
  --env-var "clientId=my_client_id" ^
  --env-var "clientSecret=my_client_secret" ^
  --verbose
```

---

## 💡 Consejos

- **Mantén las credenciales seguras**: Nunca commitees `clientSecret` en git
- **Usa variables de entorno**: Para CI/CD, usa variables de entorno del sistema
- **Guarda credenciales en `.env`**: Usa un archivo `.env` local (sin trackear en git)
- **Automatiza con CI/CD**: Usa GitHub Actions, GitLab CI, Jenkins, etc.
