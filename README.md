# Portex QA Challenge - Infosel Technical Assessment

## Overview

Este proyecto es una solución completa al Reto Técnico de QA Engineer para Portex Mia (Infosel). Implementa una estrategia de pruebas exhaustiva que incluye pruebas funcionales y no funcionales (rendimiento y estrés) sobre la API de Portex en ambiente QA.

### Objetivo del Reto

Validar la funcionalidad y rendimiento del sistema Portex mediante:
- **Pruebas Funcionales**: Autenticación, validación de endpoints, casos negativos, edge cases, contrato e integración
- **Pruebas de Rendimiento**: Validación de Service Level Objectives (SLOs) bajo diferentes escenarios de carga
- **Documentación**: Reportes detallados de hallazgos y cumplimiento de requisitos

### Ambiente de Pruebas

- **API QA**: `https://portex-api-qa.infosel.com`
- **Autenticación**: OAuth2 via Keycloak (`https://accounts-qa.infosel.com/realms/wealth-tech`)
- **Frontend QA**: `https://portex-qa.infosel.com/`

## Setup

Instrucciones para configurar el entorno de pruebas.

### Requisitos Previos

- Node.js y npm instalados
- Newman: `npm install -g newman`
- k6: `npm install -g k6` (para pruebas de rendimiento)

## Dependencias

- **Pruebas Funcionales**: Postman / Insomnia / Bruno
- **Pruebas de Rendimiento**: k6 (seleccionado sobre JMeter por mejor rendimiento y sintaxis moderna)
- **Ejecución CLI**: Newman

## Cómo ejecutar

### Pruebas Funcionales con Newman

#### Instalación de Newman
```bash
npm install -g newman
```

#### Ejecutar con Credenciales (Recomendado)

**CMD:**
```bash
run-tests.bat tu_client_id tu_client_secret
```

**PowerShell:**
```powershell
.\run-tests.ps1 -ClientId "tu_client_id" -ClientSecret "tu_client_secret"
```

#### Resultados HTML

Después de ejecutar, encontrarás los reportes HTML en:
- `reports/newman-results/bootstrap-report.html`
- `reports/newman-results/functional-report.html`

Para abrir uno en Windows:
```cmd
start "" "reports\newman-results\bootstrap-report.html"
```

#### Ejecutar Interactivamente (sin parámetros)

**CMD:**
```bash
run-tests.bat
```

**PowerShell:**
```powershell
.\run-tests.ps1
```

#### Ejecutar Colecciones Individuales
Ver: [functional/NEWMAN-SETUP.md](functional/NEWMAN-SETUP.md)

#### Ejecución Directa con PowerShell

Para ejecutar la colección Bootstrap directamente con Newman en PowerShell:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
newman run "functional\collections\Portex Bootstrap.postman_collection.json" -e "functional\collections\Portex Bootstrap QA.postman_environment.json" --env-var "clientId=test-sa" --env-var "clientSecret=LR8qvMGwlGLiLwEvZfT287jHuo4Tdyhm"
```

### Colecciones Disponibles

1. **Portex Bootstrap** - Setup inicial y configuración de variables
2. **Portex Functional Base** - Casos de prueba funcionales
3. **Portex Portfolio Consistency** - Flujo encadenado de token, catálogos, posiciones, dashboard y rendimientos con validación de consistencia; se ejecuta con el environment file `functional/collections/Portex Bootstrap QA.postman_environment.json`
4. **Entorno**: Portex Bootstrap QA

### Pruebas de Rendimiento y Estrés con k6

#### Instalación de k6
```bash
npm install -g k6
```

#### Ejecutar Suite Completa (4 Escenarios)

**CMD:**
```bash
cd performance/scripts
run-k6-tests.bat tu_client_id tu_client_secret
```

**PowerShell:**
```powershell
cd performance/scripts
.\run-k6-tests.ps1 -ClientId "tu_client_id" -ClientSecret "tu_client_secret"
```

#### Ejecutar Interactivamente (sin parámetros)

**CMD:**
```bash
run-k6-tests.bat
```

**PowerShell:**
```powershell
.\run-k6-tests.ps1
```

#### Ejecución Directa con k6

Para ejecutar un escenario específico directamente con k6 en PowerShell:

```powershell
k6 run k6-scenarios\scenario-a-baseline.js --env CLIENT_ID="tu_client_id" --env CLIENT_SECRET="tu_client_secret" --env OFFICE_ID="tu_office_id"
```

#### Escenarios de Prueba Disponibles

1. **Escenario A: Carga Base Sostenida**
   - 20 usuarios concurrentes durante 2 minutos
   - Endpoint: `/v1/wt-portfolio-real/portfolio/detail`
   - SLO: p95 < 800ms

2. **Escenario B: Pico de Concurrencia**
   - Rampa 1→80 usuarios en 30s, sostenido 1 minuto
   - Endpoint: `/v1/wt-portfolio-real/position`
   - SLO: p95 < 1s
   - Documenta degradación vs baseline

3. **Escenario C: Estrés hasta Punto de Quiebre**
   - Escalada: +10 usuarios cada 30s
   - Endpoint: `/v1/wt-portfolio-real/portfolio/dashboard/card`
   - Detecta automáticamente punto de quiebre
   - SLO: p95 < 1.2s

4. **Escenario D: Flujo Mixto Concurrente**
   - 50 usuarios ejecutando 6 endpoints secuencialmente
   - Endpoints: portfolio/detail, position, dashboard/card, returns, investment/twr, catalogs
   - Valida SLO de cada paso del flujo

#### Resultados y Reportes

Los resultados se guardan en `performance/results/`:
- `scenario-a-results.json` - Resultados Escenario A
- `scenario-b-results.json` - Resultados Escenario B
- `scenario-c-results.json` - Resultados Escenario C
- `scenario-d-results.json` - Resultados Escenario D
- `portex-performance-results.json` - Consolidado de todos los escenarios
- `portex-performance-report.html` - Reporte visual

Ver: [reports/performance-findings.md](reports/performance-findings.md) para análisis de hallazgos

### Estructura del Proyecto

- `test-plan/` - Estrategia y planificación de pruebas
- `functional/` - Pruebas funcionales con colecciones Postman
- `performance/` - Scripts y resultados de pruebas de rendimiento
- `reports/` - Reportes y hallazgos

## Estrategia de Pruebas

### Parte 1: Pruebas Funcionales

#### Alcance

Validación de la funcionalidad del sistema Portex mediante colecciones Postman/Newman que cubren:

- **Autenticación**: OAuth2, validación de tokens, expiración, autorización
- **Catálogos**: Listado, filtrado, SEPOMEX
- **Portafolio**: Posiciones, detalle, dashboard cards
- **Rendimientos**: TWR, fees, validación de contratos
- **Clientes**: Gestión, validación RFC, onboarding
- **Usuarios**: Gestión, roles, permisos
- **Compliance**: Reportes, análisis de riesgo

#### Metodología

- **Herramienta**: Postman / Newman (CLI)
- **Entorno**: QA (`https://portex-api-qa.infosel.com`)
- **Autenticación**: OAuth2 via Keycloak (`https://accounts-qa.infosel.com/realms/wealth-tech`)
- **Casos de Prueba**: 30+ casos cubriendo happy paths, negativos, edge cases e integración

Ver matriz completa: [functional/test-cases.md](functional/test-cases.md)

### Parte 2: Pruebas No Funcionales (Rendimiento y Estrés)

#### Objetivos de Rendimiento (SLOs)

| Endpoint | Métrica | p50 Esperado | p95 Esperado | p99 Esperado |
|----------|---------|--------------|--------------|--------------|
| GET `/v1/wt-portfolio-real/portfolio/detail` | Latencia (ms) | < 300 | < 800 | < 1500 |
| GET `/v1/wt-portfolio-real/position` | Latencia (ms) | < 400 | < 1000 | < 2000 |
| GET `/v1/wt-portfolio-real/portfolio/dashboard/card` | Latencia (ms) | < 500 | < 1200 | < 2500 |
| GET `/v1/wt-returns/returns` | Latencia (ms) | < 400 | < 1000 | < 2000 |
| GET `/v1/wt-returns/investment/twr` | Latencia (ms) | < 600 | < 1500 | < 3000 |
| GET `/api/v1/catalog/catalogs` | Latencia (ms) | < 200 | < 500 | < 1000 |

#### Por qué K6

Se seleccionó **k6** para las pruebas de rendimiento por:
- **Rendimiento**: Basado en Go, superior para pruebas de carga masivas vs JMeter
- **Sintaxis Moderna**: JavaScript/ES6, fácil de mantener y escalar
- **SLOs Nativos**: Soporte integrado para thresholds y validación de SLOs
- **Reportes**: Genera JSON + HTML automáticamente sin dependencias externas
- **Flexibilidad**: Permite escenarios complejos con lógica condicional
- **CI/CD Ready**: Integración directa con pipelines

Ver plan detallado: [test-plan/test-plan.md](test-plan/test-plan.md)

## Reportes y Hallazgos

### Reportes Disponibles

- **[reports/findings.md](reports/findings.md)** - Hallazgos generales del proyecto
- **[reports/performance-findings.md](reports/performance-findings.md)** - Análisis detallado de rendimiento y cumplimiento de SLOs
- **[reports/newman-results/](reports/newman-results/)** - Resultados HTML y JSON de pruebas funcionales

### Hallazgos Encontrados

Durante la ejecución de las pruebas se identificaron los siguientes hallazgos:

- **Gestión de Tokens**: Cuando se genera un token nuevo, el token anterior sigue funcionando (no se invalida automáticamente)
- **Documentación de Expiración**: El campo `"expires_in"` en la respuesta de autenticación no indica la unidad de medida (segundos, minutos, etc.)
- **Manejo de Autenticación**: Algunos servicios al no especificar el tipo de Auth se quedan colgados en la petición sin enviar ningún tipo de error o status code
- **Validación de Parámetros**: Algunos servicios cuando no tienen un parámetro válido o datos se quedan colgados en la petición sin enviar ningún tipo de error o status code

### Estado Actual

- **Pruebas Funcionales**: Implementadas y listas para ejecutar
- **Pruebas de Rendimiento**: Scripts desarrollados, pendiente ejecución y análisis
- **Documentación**: Estructura completa, pendiente llenar con resultados reales

## Ejemplos de Uso

Para ejemplos detallados de ejecución con Newman, ver: [EXAMPLES.md](EXAMPLES.md)

## Contribución y Notas

- Este proyecto fue desarrollado como parte del reto técnico de QA Engineer para Infosel
- Las credenciales (clientId/clientSecret) deben proporcionarse al momento de ejecutar las pruebas
- Los resultados de las pruebas deben documentarse en los archivos de hallazgos correspondientes
- Mantener la seguridad: nunca commitear credenciales reales en el repositorio

## Próximos Pasos

1. Ejecutar pruebas funcionales con credenciales válidas
2. Ejecutar suite de pruebas de rendimiento
3. Documentar hallazgos en los reportes correspondientes
4. Analizar cumplimiento de SLOs y generar recomendaciones
5. Validar consistencia de datos en flujos integrados