# Setup de Pruebas de Rendimiento K6 - Portex QA

**Versión**: 1.0  
**Fecha**: Mayo 2026  
**Status**: ✓ Listo para ejecutar

---

## Prerrequisitos

### Software Requerido

- **Node.js** ≥ 14.x (para ejecutar scripts)
- **npm** ≥ 6.x (gestor de paquetes)
- **k6** ≥ 0.48.0 (herramienta de pruebas de carga)

### Verificar Instalación

```bash
node --version
npm --version
k6 version
```

### Instalar Dependencias

Si falta alguna dependencia:

```bash
# Node.js: Descargar desde https://nodejs.org/

# k6: Instalar globalmente
npm install -g k6
```

---

## Estructura de Archivos

```
performance/
├── scripts/
│   ├── k6-scenarios/                    # Scripts de cada escenario
│   │   ├── scenario-a-baseline.js       # Carga base sostenida (20 VUs, 2 min)
│   │   ├── scenario-b-spike.js          # Pico de concurrencia (1→80 VUs)
│   │   ├── scenario-c-stress.js         # Estrés hasta quiebre (+10 VUs/30s)
│   │   └── scenario-d-mixed.js          # Flujo mixto (50 VUs, 6 endpoints)
│   │
│   ├── k6-shared/                       # Módulos compartidos
│   │   ├── config.js                    # URLs, endpoints, configuración
│   │   ├── auth.js                      # Autenticación OAuth2 Keycloak
│   │   ├── slos.js                      # Definición y validación de SLOs
│   │   └── reporter.js                  # Generador de reportes JSON/HTML
│   │
│   ├── libs/                            # Utilidades
│   ├── run-all-scenarios.js             # Executor principal (Node.js)
│   ├── run-k6-tests.bat                 # Script ejecutor (Windows CMD)
│   ├── run-k6-tests.ps1                 # Script ejecutor (Windows PowerShell)
│   └── verify-dependencies.sh           # Verificar dependencias
│
└── results/                             # Resultados de ejecución (generado)
    ├── scenario-a-results.json
    ├── scenario-b-results.json
    ├── scenario-c-results.json
    ├── scenario-d-results.json
    ├── portex-performance-results.json   # Consolidado
    └── portex-performance-report.html    # Reporte visual
```

---

## Cómo Ejecutar

### Opción 1: Script Batch (Windows CMD)

```bash
cd performance\scripts
run-k6-tests.bat tu_client_id tu_client_secret
```

O sin parámetros (solicitará entrada interactiva):

```bash
run-k6-tests.bat
```

### Opción 2: PowerShell (Windows)

```powershell
cd performance\scripts
.\run-k6-tests.ps1 -ClientId "tu_client_id" -ClientSecret "tu_client_secret"
```

O sin parámetros:

```powershell
.\run-k6-tests.ps1
```

### Opción 3: Node.js Directo

```bash
cd performance/scripts
CLIENT_ID=xxx CLIENT_SECRET=xxx node run-all-scenarios.js
```

O:

```bash
node run-all-scenarios.js --client-id xxx --client-secret xxx
```

### Opción 4: k6 Individual (Escenario específico)

```bash
cd performance/scripts

# Escenario A
k6 run k6-scenarios/scenario-a-baseline.js \
  --env CLIENT_ID=xxx \
  --env CLIENT_SECRET=xxx

# Escenario B
k6 run k6-scenarios/scenario-b-spike.js \
  --env CLIENT_ID=xxx \
  --env CLIENT_SECRET=xxx

# Escenario C
k6 run k6-scenarios/scenario-c-stress.js \
  --env CLIENT_ID=xxx \
  --env CLIENT_SECRET=xxx

# Escenario D
k6 run k6-scenarios/scenario-d-mixed.js \
  --env CLIENT_ID=xxx \
  --env CLIENT_SECRET=xxx
```

### Opción 5: Usar archivo de environment de Postman

Puedes reutilizar el archivo de environment de Postman para inyectar todas las variables necesarias:

```bash
cd performance/scripts
run-k6-tests.bat --env-file "..\..\functional\collections\Portex Bootstrap QA.postman_environment.json"
```

O en PowerShell:

```powershell
cd performance/scripts
./run-k6-tests.ps1 -EnvFile "../../functional/collections/Portex Bootstrap QA.postman_environment.json"
```

O directamente con Node.js:

```bash
cd performance/scripts
node run-all-scenarios.js --env-file "../../functional/collections/Portex Bootstrap QA.postman_environment.json"
```

Esto cargará todas las variables del archivo Postman y las pasará a los escenarios k6 automáticamente.

### Ejecutar un solo escenario

Puedes ejecutar un escenario específico por nombre (A, B, C, D) o por archivo:

```bash
cd performance/scripts
run-k6-tests.bat --scenario A
run-k6-tests.bat --scenario scenario-b-spike.js
```

O en PowerShell:

```powershell
cd performance/scripts
./run-k6-tests.ps1 -Scenario "B"
./run-k6-tests.ps1 -Scenario "scenario-c-stress.js"
```

O directamente con Node.js:

```bash
cd performance/scripts
node run-all-scenarios.js --scenario B
node run-all-scenarios.js --scenario scenario-d-mixed.js
```

Esto ejecutará solo el escenario seleccionado y generará el reporte correspondiente en la carpeta de resultados.

---

## Variables de Entorno

| Variable | Obligatoria | Valor de Ejemplo | Descripción |
|----------|-------------|------------------|-------------|
| `CLIENT_ID` | ✓ SÍ | `my-client-id` | ID de cliente OAuth2 |
| `CLIENT_SECRET` | ✓ SÍ | `my-secret-key` | Secreto de cliente OAuth2 |
| `OFFICE_ID` | ✗ No | `OFFICE-001` | ID de oficina (opcional) |
| `API_BASE_URL` | ✗ No | `https://portex-api-qa.infosel.com` | URL base API (default: QA) |
| `TIMEOUT` | ✗ No | `30000` | Timeout en ms (default: 30s) |

---

## Flujo de Ejecución

### Ejecución Completa (Recomendado)

Los 4 escenarios se ejecutan **secuencialmente**:

```
Inicio
  ↓
ESCENARIO A: Carga Base Sostenida (20 VUs × 2 min)
  ├─ Valida: /portfolio/detail (SLO p95 < 800ms)
  ↓
ESCENARIO B: Pico de Concurrencia (rampa 1→80 VUs)
  ├─ Valida: /position (SLO p95 < 1s)
  ├─ Mide: Degradación vs baseline
  ↓
ESCENARIO C: Estrés hasta Quiebre (+10 VUs/30s)
  ├─ Valida: /portfolio/dashboard/card (SLO p95 < 1.2s)
  ├─ Detecta: Punto de quiebre automáticamente
  ↓
ESCENARIO D: Flujo Mixto Concurrente (50 VUs × 6 endpoints)
  ├─ Valida: Todos los endpoints con SLOs propios
  ├─ Mide: Latencia total del flujo
  ↓
CONSOLIDACIÓN: Reporte unificado JSON + HTML
  ↓
Fin
```

**Duración estimada**: 15-20 minutos (todos los escenarios)

---

## Resultados

### Archivos Generados

Después de ejecutar, en `performance/results/`:

- **`scenario-a-results.json`** - Resultados escenario A (JSON)
- **`scenario-b-results.json`** - Resultados escenario B (JSON)
- **`scenario-c-results.json`** - Resultados escenario C (JSON)
- **`scenario-d-results.json`** - Resultados escenario D (JSON)
- **`portex-performance-results.json`** - Consolidado de todos
- **`portex-performance-report.html`** - Reporte visual

### Interpretar Resultados

#### Consola

Cada escenario imprime en consola:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ESCENARIO A - CARGA BASE SOSTENIDA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Duración: 120.45s
Usuarios: 20
Endpoint: /v1/wt-portfolio-real/portfolio/detail
SLO esperado (p95): < 800ms

[Métricas detalladas]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

#### JSON

```json
{
  "scenario": "A",
  "timestamp": "2026-05-11T10:30:00.000Z",
  "summary": {
    "totalRequests": 2400,
    "failedRequests": 0,
    "errorRate": 0,
    "sloViolations": 0
  },
  "endpoints": {
    "portfolioDetail": {
      "metrics": {
        "latency": {
          "p50": 250.5,
          "p95": 750.2,
          "p99": 1450.8
        },
        "sloStatus": {
          "p50Met": true,
          "p95Met": true,
          "p99Met": true
        }
      }
    }
  }
}
```

#### HTML

Reporte visual con:
- Resumen ejecutivo (tarjetas de métricas)
- Tabla comparativa: Actual vs SLO por endpoint
- Gráficos de latencia (si aplica)
- Status visual ✓/✗ para cada SLO

---

## Documentación de Hallazgos

### Ubicación

`reports/performance-findings.md`

### Contenido

Después de ejecutar, completar:

- Resumen ejecutivo
- Tabla de SLO Compliance
- Resultados por escenario
- Hallazgos críticos (incumplimientos de SLO)
- Recomendaciones

---

## Validación Manual

### Escenario A Individual

Para probar sintaxis y conectividad sin ejecutar todos:

```bash
k6 run k6-scenarios/scenario-a-baseline.js \
  --env CLIENT_ID=test \
  --env CLIENT_SECRET=test \
  --vus 2 \
  --duration 30s
```

Esto ejecuta con 2 VUs durante 30 segundos (rápido para validar).

---

## Troubleshooting

### Error: "k6 command not found"

**Solución**: Instalar k6 globalmente

```bash
npm install -g k6
```

### Error: "Failed to get token"

**Posibles causas**:
- CLIENT_ID o CLIENT_SECRET incorrectos
- Keycloak no accesible
- Credenciales sin permisos

**Solución**: Verificar credenciales en [functional/collections/Portex Bootstrap QA.postman_environment.json](../../functional/collections/Portex%20Bootstrap%20QA.postman_environment.json)

### Error: "Connection timeout"

**Causa**: API QA no responde o está lenta

**Solución**: Aumentar timeout

```bash
k6 run scenario-a-baseline.js --env TIMEOUT=60000 ...
```

### Request rate limitado

Si ves muchos 429 (Too Many Requests):

**Causa**: Rate limiting del API

**Solución**: Reducir VUs o agregar delays

---

## Referencia Completa

- [test-plan.md](../test-plan/test-plan.md) - Plan detallado de pruebas y SLOs
- [README.md](../README.md) - Instrucciones generales del proyecto
- [performance-findings.md](../reports/performance-findings.md) - Plantilla de hallazgos

---

## Soporte

Para dudas o problemas:

1. Revisar logs en consola
2. Validar credenciales
3. Ejecutar Escenario A en aislamiento para debug
4. Verificar conectividad con `ping portex-api-qa.infosel.com`

---

**Status**: ✓ Listo para ejecutar  
**Última actualización**: Mayo 2026
