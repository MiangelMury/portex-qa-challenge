# Ejecutar Colecciones con Newman

## Requisitos Previos

- Node.js y npm instalados
- Newman: `npm install -g newman`

## Instalación de Newman

```bash
npm install -g newman
```

## Ejecución de Colecciones

### Opción 1: Script Automatizado con Credenciales (CMD)

#### Con parámetros en línea de comandos:
```bash
run-tests.bat tu_client_id tu_client_secret
```

#### Ejemplo:
```bash
run-tests.bat my_client_id my_client_secret
```

#### Sin parámetros (pedirá entrada interactiva):
```bash
run-tests.bat
```

### Opción 2: Script PowerShell con Credenciales

#### Con parámetros:
```powershell
.\run-tests.ps1 -ClientId "tu_client_id" -ClientSecret "tu_client_secret"
```

#### Ejemplo:
```powershell
.\run-tests.ps1 -ClientId "my_client_id" -ClientSecret "my_client_secret"
```

#### Sin parámetros (pedirá entrada interactiva, con contraseña oculta):
```powershell
.\run-tests.ps1
```

### Opción 3: Comandos Individuales con Variables

#### Ejecutar Portex Bootstrap con credenciales:
```bash
newman run "functional/collections/Portex Bootstrap.postman_collection.json" \
  -e "functional/collections/Portex Bootstrap QA.postman_environment.json" \
  --env-var "clientId=tu_client_id" \
  --env-var "clientSecret=tu_client_secret" \
  --reporters cli,json \
  --reporter-json-export "reports/newman-results/bootstrap-results.json"
```

#### Ejecutar Portex Functional Base con credenciales:
```bash
newman run "functional/collections/Portex Functional Base.postman_collection.json" \
  -e "functional/collections/Portex Bootstrap QA.postman_environment.json" \
  --env-var "clientId=tu_client_id" \
  --env-var "clientSecret=tu_client_secret" \
  --reporters cli,json \
  --reporter-json-export "reports/newman-results/functional-results.json"
```

#### Ejecutar Portex Portfolio Consistency con credenciales:
```bash
newman run "functional/collections/Portex Portfolio Consistency.postman_collection.json" \
  -e "functional/collections/Portex Bootstrap QA.postman_environment.json" \
  --env-var "clientId=tu_client_id" \
  --env-var "clientSecret=tu_client_secret" \
  --reporters cli,json \
  --reporter-json-export "reports/newman-results/portfolio-consistency-results.json"
```

> Nota: Para ejecutar correctamente esta colección con el environment file, complete los valores de `officeId`, `investmentAccount` y `positionDate` en `functional/collections/Portex Bootstrap QA.postman_environment.json`.

## Opción 4: Variables de Entorno del Sistema

### Windows (CMD):
```bash
set CLIENT_ID=tu_client_id
set CLIENT_SECRET=tu_client_secret

newman run "functional/collections/Portex Bootstrap.postman_collection.json" ^
  -e "functional/collections/Portex Bootstrap QA.postman_environment.json" ^
  --env-var "clientId=%CLIENT_ID%" ^
  --env-var "clientSecret=%CLIENT_SECRET%"
```

### Windows (PowerShell):
```powershell
$env:CLIENT_ID = "tu_client_id"
$env:CLIENT_SECRET = "tu_client_secret"

newman run "functional/collections/Portex Bootstrap.postman_collection.json" `
  -e "functional/collections/Portex Bootstrap QA.postman_environment.json" `
  --env-var "clientId=$env:CLIENT_ID" `
  --env-var "clientSecret=$env:CLIENT_SECRET"
```

### Linux/Mac:
```bash
export CLIENT_ID="tu_client_id"
export CLIENT_SECRET="tu_client_secret"

newman run "functional/collections/Portex Bootstrap.postman_collection.json" \
  -e "functional/collections/Portex Bootstrap QA.postman_environment.json" \
  --env-var "clientId=$CLIENT_ID" \
  --env-var "clientSecret=$CLIENT_SECRET"
```

## Parámetros Útiles de Newman

| Parámetro | Descripción |
|-----------|-------------|
| `-e, --environment` | Archivo de entorno |
| `--env-var` | Pasar variable individual (formato: key=value) |
| `--reporters` | Tipos de reportes (cli, json, html) |
| `--reporter-json-export` | Ruta para exportar reporte JSON |
| `-n, --iteration-count` | Número de iteraciones |
| `--timeout-request` | Timeout por request (ms) |
| `--timeout-script` | Timeout por script (ms) |
| `-x, --suppress-exit-code` | Suprimir código de salida en errores |

## Resultados

Los resultados se guardarán en: `reports/newman-results/`

- `bootstrap-results.json` - Resultados de Portex Bootstrap
- `functional-results.json` - Resultados de Portex Functional Base
- `portfolio-consistency-results.json` - Resultados de Portex Portfolio Consistency

## Flujo de Variables

El script ejecuta en este orden:

1. **Bootstrap Collection** - Obtiene y configura:
   - `accessToken` - Token de autenticación
   - `officeId` - ID de oficina
   - `clientIdValue` - ID del cliente
   - `investmentAccount` - Cuenta de inversión
   - `folio` - Folio de análisis

2. **Functional Collection** - Usa todas las variables configuradas

## Resolver Problemas

### Error: "npm: The term 'npm' is not recognized"
- Instala Node.js desde https://nodejs.org/

### Error: "newman: The term 'newman' is not recognized"
```bash
npm install -g newman
```

### Error: "Invalid request"
- Verifica que `clientId` y `clientSecret` sean correctos
- Verifica la URL base del API
- Comprueba la conectividad a `https://portex-api-qa.infosel.com`
