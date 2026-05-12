# Plan de Pruebas - Portex QA Challenge

## Estrategia de Pruebas

Descripción de la estrategia global de pruebas para el proyecto Portex, incluyendo pruebas funcionales y no funcionales (rendimiento y estrés).

---

## Parte 1: Pruebas Funcionales

### Alcance

Validación de la funcionalidad del sistema Portex mediante colecciones Postman/Newman.

### Colecciones Disponibles

1. **Portex Bootstrap** - Setup inicial y obtención de tokens
2. **Portex Functional Base** - Casos de prueba funcionales básicos
3. **Portex Portfolio Consistency** - Validación de flujo integrado y consistencia de datos

### Metodología

- **Herramienta**: Postman / Newman (CLI)
- **Entorno**: QA (`https://portex-api-qa.infosel.com`)
- **Autenticación**: OAuth2 via Keycloak (`https://accounts-qa.infosel.com/realms/wealth-tech`)

---

## Parte 2: Pruebas No Funcionales (Rendimiento y Estrés)

### 2.1 Objetivos de Rendimiento (SLOs Propuestos)

Define y valida los siguientes Service Level Objectives (SLOs) por endpoint. Si el sistema no los cumple, se documenta como hallazgo.

#### Códigos HTTP Esperados
- **200**: OK
- **400**: Bad Request
- **401**: Unauthorized
- **403**: Forbidden
- **404**: Not Found

#### SLOs por Endpoint

| Endpoint | Métrica | p50 Esperado | p95 Esperado | p99 Esperado |
|----------|---------|--------------|--------------|--------------|
| GET `/v1/wt-portfolio-real/portfolio/detail` | Latencia (ms) | < 300 | < 800 | < 1500 |
| GET `/v1/wt-portfolio-real/position` | Latencia (ms) | < 400 | < 1000 | < 2000 |
| GET `/v1/wt-portfolio-real/portfolio/dashboard/card` | Latencia (ms) | < 500 | < 1200 | < 2500 |
| GET `/v1/wt-returns/returns` | Latencia (ms) | < 400 | < 1000 | < 2000 |
| GET `/v1/wt-returns/investment/twr` | Latencia (ms) | < 600 | < 1500 | < 3000 |
| GET `/api/v1/catalog/catalogs` | Latencia (ms) | < 200 | < 500 | < 1000 |

---

### 2.2 Escenarios de Carga y Validación de SLOs

Cada escenario está diseñado para validar específicamente los SLOs definidos en la sección 2.1.

#### Escenario A: Carga Base Sostenida

**Propósito**: Validar SLO de `/portfolio/detail` bajo carga base

**Configuración**:
- Usuarios concurrentes: 20
- Duración: 2 minutos
- Endpoint: `GET /v1/wt-portfolio-real/portfolio/detail`

**Métricas Clave**:
- Tasa de error
- Latencia promedio
- Percentiles: p50, p95, p99
- Códigos HTTP retornados

**Validación contra SLO 2.1**:
- ✓ p50 < 300ms
- ✓ p95 < 800ms
- ✓ p99 < 1500ms

**Éxito del Test**: Si TODOS los SLOs se cumplen, el test es PASS.

---

#### Escenario B: Pico de Concurrencia

**Propósito**: Validar SLO de `/position` bajo spike de carga y medir degradación

**Configuración**:
- Fase 1 (Rampa): 1 → 80 usuarios en 30 segundos
- Fase 2 (Sostenido): 80 usuarios por 1 minuto
- Fase 3 (Ramp down): 80 → 0 usuarios en 10 segundos
- Endpoint: `GET /v1/wt-portfolio-real/position`

**Métricas Clave**:
- Throughput (req/s)
- Errores 5xx
- Latencia p95 en baseline (primeros 10 VUs)
- Latencia p95 en pico (80 VUs)
- Degradación: (latencia_pico - latencia_base) / latencia_base

**Validación contra SLO 2.1**:
- ✓ p50 < 400ms (pico)
- ✓ p95 < 1000ms (pico)
- ✓ p99 < 2000ms (pico)
- ⚠ Documenta % degradación vs baseline

**Éxito del Test**: Si TODOS los SLOs se cumplen en fase pico y degradación < 100%.

---

#### Escenario C: Estrés hasta Punto de Quiebre

**Propósito**: Encontrar punto de quiebre del sistema y documentar a qué nivel de concurrencia se incumple SLO

**Configuración**:
- Usuarios iniciales: 10
- Incremento: +10 usuarios cada 30 segundos
- Criterio de parada: Se activa cuando se cumple CUALQUIERA de:
  - Error rate > 5%
  - Latencia p95 > 3x latencia baseline
  - Incumplimiento de SLO p95
- Endpoint: `GET /v1/wt-portfolio-real/portfolio/dashboard/card`

**Métricas Clave**:
- Latencia p50, p95, p99 por cada escalada
- Tasa de error por escalada
- Códigos HTTP
- Nivel exacto de concurrencia donde se activa parada

**Validación contra SLO 2.1**:
- ✓ Identifica en qué número de VUs se incumple p95 < 1200ms
- ⚠ Documenta punto de quiebre como hallazgo
- ⚠ Recomienda capacidad máxima sostenible

**Éxito del Test**: Se documenta el punto de quiebre (hallazgo). Si quiebre ocurre > 100 VUs, es aceptable. Si < 50 VUs, es crítico.

---

#### Escenario D: Flujo Mixto Concurrente (Opcional, Valorado)

**Propósito**: Validar SLOs de 6 endpoints bajo carga mixta concurrente en flujo integrado

**Configuración**:
- Usuarios concurrentes: 50
- Duración: 5 minutos
- Flujo secuencial por usuario:
  1. `GET /v1/wt-portfolio-real/portfolio/detail`
  2. `GET /v1/wt-portfolio-real/position`
  3. `GET /v1/wt-portfolio-real/portfolio/dashboard/card`
  4. `GET /v1/wt-returns/returns`
  5. `GET /v1/wt-returns/investment/twr`
  6. `GET /api/v1/catalog/catalogs`

**Métricas Clave**:
- Latencia de cada paso del flujo
- Latencia total del flujo (suma de 6 pasos)
- Throughput total (flujos completados/s)
- Validación SLO por paso

**Validación contra SLO 2.1**:
- ✓ Paso 1 (Portfolio Detail): p50 < 300ms
- ✓ Paso 2 (Position): p50 < 400ms
- ✓ Paso 3 (Dashboard Card): p50 < 500ms
- ✓ Paso 4 (Returns): p50 < 400ms
- ✓ Paso 5 (Investment TWR): p50 < 600ms
- ✓ Paso 6 (Catalogs): p50 < 200ms

**Éxito del Test**: Si TODOS los pasos cumplen sus SLOs de p50 individuales.

---

### 2.3 Herramientas

#### Por qué K6

Se seleccionó **k6** para las pruebas de rendimiento por las siguientes razones:

1. **Rendimiento**: Basado en Go, superior para pruebas de carga masivas vs JMeter
2. **Sintaxis Moderna**: JavaScript/ES6, fácil de mantener y escalar
3. **SLOs Nativos**: Soporte integrado para thresholds y validación de SLOs
4. **Reportes**: Genera JSON + HTML automáticamente sin dependencias externas
5. **Flexibilidad**: Permite escenarios complejos con lógica condicional
6. **Comunidad**: Documentación robusta y activa comunidad de soporte
7. **CI/CD Ready**: Integración directa con pipelines (exit codes, JSON output)

**Alternativas consideradas**:
- JMeter: GUI pesada, menos flexible en flujos complejos
- Locust: Python-based, menos performante para carga masiva
- Gatling: Scala-based, curva de aprendizaje más pronunciada
- Artillery: Más limitado en validaciones de SLO

#### Instalación

```bash
npm install -g k6
```

#### Ejecución

Ver: [README.md - Pruebas de Rendimiento y Estrés con k6](../README.md#pruebas-de-rendimiento-y-estrés-con-k6)

---

### 2.4 Resultados Esperados y Documentación

#### Documentación de Hallazgos

Todos los incumplimientos de SLO se documentan en: [reports/performance-findings.md](../reports/performance-findings.md)

#### Tabla de SLO Compliance

| Endpoint | Escenario | p50 (Actual) | p95 (Actual) | p99 (Actual) | p50 (SLO) | p95 (SLO) | p99 (SLO) | Status |
|----------|-----------|--------------|--------------|--------------|-----------|-----------|-----------|--------|
| `/portfolio/detail` | A | - | - | - | 300 | 800 | 1500 | TBD |
| `/position` | B | - | - | - | 400 | 1000 | 2000 | TBD |
| `/portfolio/dashboard/card` | C | - | - | - | 500 | 1200 | 2500 | TBD |
| `/returns` | D | - | - | - | 400 | 1000 | 2000 | TBD |
| `/investment/twr` | D | - | - | - | 600 | 1500 | 3000 | TBD |
| `/catalogs` | D | - | - | - | 200 | 500 | 1000 | TBD |

---

### 2.5 Estructura de Entregables

```
performance/
├── scripts/
│   ├── k6-scenarios/
│   │   ├── scenario-a-baseline.js
│   │   ├── scenario-b-spike.js
│   │   ├── scenario-c-stress.js
│   │   └── scenario-d-mixed.js
│   ├── k6-shared/
│   │   ├── config.js
│   │   ├── auth.js
│   │   ├── slos.js
│   │   └── reporter.js
│   ├── libs/
│   ├── run-all-scenarios.js
│   ├── run-k6-tests.bat
│   └── run-k6-tests.ps1
└── results/
    ├── scenario-a-results.json
    ├── scenario-b-results.json
    ├── scenario-c-results.json
    ├── scenario-d-results.json
    ├── portex-performance-results.json
    └── portex-performance-report.html
```

---

## Conclusión

Este plan de pruebas asegura cobertura completa de funcionalidad (Parte 1) y rendimiento (Parte 2), con validación clara de SLOs y documentación de hallazgos.
