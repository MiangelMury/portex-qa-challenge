# Hallazgos de Rendimiento - Portex QA

**Fecha de Ejecución**: [Por Completar]  
**Ambiente**: QA (`https://portex-api-qa.infosel.com`)  
**Duración Total**: [Por Completar]

---

## Resumen Ejecutivo

### Estado General

- **SLOs Cumplidos**: [X] / 6 endpoints
- **Escenarios Ejecutados**: [X] / 4
- **Hallazgos Críticos**: [X]
- **Hallazgos Advertencia**: [X]

### Conclusión

[Por Completar]

---

## Tabla de SLO Compliance (2.1 vs 2.2)

| Endpoint | Escenario | p50 (Actual ms) | p50 (SLO ms) | p95 (Actual ms) | p95 (SLO ms) | p99 (Actual ms) | p99 (SLO ms) | Status |
|----------|-----------|-----------------|--------------|-----------------|--------------|-----------------|--------------|--------|
| `/portfolio/detail` | A | - | 300 | - | 800 | - | 1500 | ⏳ TBD |
| `/position` | B | - | 400 | - | 1000 | - | 2000 | ⏳ TBD |
| `/portfolio/dashboard/card` | C | - | 500 | - | 1200 | - | 2500 | ⏳ TBD |
| `/returns` | D | - | 400 | - | 1000 | - | 2000 | ⏳ TBD |
| `/investment/twr` | D | - | 600 | - | 1500 | - | 3000 | ⏳ TBD |
| `/catalogs` | D | - | 200 | - | 500 | - | 1000 | ⏳ TBD |

---

## Resultados por Escenario

### Escenario A: Carga Base Sostenida

**Status**: [Por Completar]

**Configuración**:
- Usuarios concurrentes: 20
- Duración: 2 minutos
- Endpoint: `GET /v1/wt-portfolio-real/portfolio/detail`

**Resultados**:
- Total de requests: [Por Completar]
- Error rate: [Por Completar]%
- Latencia promedio: [Por Completar]ms
- Latencia p50: [Por Completar]ms (SLO: 300ms) - ⏳ TBD
- Latencia p95: [Por Completar]ms (SLO: 800ms) - ⏳ TBD
- Latencia p99: [Por Completar]ms (SLO: 1500ms) - ⏳ TBD
- Códigos HTTP:
  - 200 OK: [Por Completar]
  - 4xx: [Por Completar]
  - 5xx: [Por Completar]

**Análisis**:
[Por Completar]

**Hallazgos**:
- [ ] Cumple con SLO p95 < 800ms
- [ ] No cumple con SLO p95 < 800ms - **CRÍTICO**
- [ ] Tasa de error aceptable (< 5%)
- [ ] No hay errores 5xx

---

### Escenario B: Pico de Concurrencia

**Status**: [Por Completar]

**Configuración**:
- Fase 1 (Rampa): 1 → 80 usuarios en 30s
- Fase 2 (Sostenido): 80 usuarios × 1 minuto
- Endpoint: `GET /v1/wt-portfolio-real/position`

**Resultados**:
- Total de requests: [Por Completar]
- Throughput (pico): [Por Completar] req/s
- Latencia baseline (10 VUs): [Por Completar]ms
- Latencia pico (80 VUs): [Por Completar]ms
- Degradación: [Por Completar]%
- Latencia p95 (pico): [Por Completar]ms (SLO: 1000ms) - ⏳ TBD
- Error rate (pico): [Por Completar]%
- Errores 5xx: [Por Completar]

**Análisis**:
[Por Completar]

**Hallazgos**:
- [ ] Degradación aceptable (< 100%)
- [ ] Degradación significativa (> 100%) - **ADVERTENCIA**
- [ ] Cumple con SLO p95 en pico
- [ ] No cumple con SLO p95 en pico - **CRÍTICO**
- [ ] Errores 5xx mínimos (< 10)
- [ ] Errores 5xx elevados - **CRÍTICO**

---

### Escenario C: Estrés hasta Punto de Quiebre

**Status**: [Por Completar]

**Configuración**:
- Usuarios iniciales: 10
- Incremento: +10 usuarios cada 30s
- Criterio de parada: Error > 5% O latencia p95 > 3x baseline
- Endpoint: `GET /v1/wt-portfolio-real/portfolio/dashboard/card`

**Punto de Quiebre**:
- Nivel de concurrencia: [Por Completar] VUs
- Razón: [Por Completar]
- Error rate en quiebre: [Por Completar]%
- Latencia p95 en quiebre: [Por Completar]ms

**Escalada de Carga**:
| VUs | Latencia Promedio (ms) | p95 (ms) | Error Rate (%) | Status |
|-----|------------------------|----------|----------------|--------|
| 10  | [Por Completar]        | [Por Completar] | [Por Completar] | ✓ |
| 20  | [Por Completar]        | [Por Completar] | [Por Completar] | [Por Completar] |
| 30  | [Por Completar]        | [Por Completar] | [Por Completar] | [Por Completar] |
| 40  | [Por Completar]        | [Por Completar] | [Por Completar] | [Por Completar] |
| 50  | [Por Completar]        | [Por Completar] | [Por Completar] | [Por Completar] |
| 60  | [Por Completar]        | [Por Completar] | [Por Completar] | [Por Completar] |
| 70  | [Por Completar]        | [Por Completar] | [Por Completar] | [Por Completar] |
| 80  | [Por Completar]        | [Por Completar] | [Por Completar] | [Por Completar] |
| 90+ | [Por Completar]        | [Por Completar] | [Por Completar] | ❌ QUIEBRE |

**Análisis**:
[Por Completar]

**Hallazgos**:
- [ ] Sistema soporta > 100 VUs - **EXCELENTE**
- [ ] Sistema soporta 50-100 VUs - **ACEPTABLE**
- [ ] Sistema quiebra < 50 VUs - **CRÍTICO**
- [ ] Punto de quiebre documentado: [Por Completar] VUs

---

### Escenario D: Flujo Mixto Concurrente

**Status**: [Por Completar]

**Configuración**:
- Usuarios concurrentes: 50
- Duración: 5 minutos
- Flujo: 6 endpoints secuenciales

**Resultados Generales**:
- Flujos completados: [Por Completar]
- Flujos exitosos: [Por Completar]
- Flujos con SLOs cumplidos: [Por Completar]
- Latencia total promedio del flujo: [Por Completar]ms

**Desglose por Paso**:

#### 1. Portfolio Detail
- Requests: [Por Completar]
- Latencia promedio: [Por Completar]ms (SLO p50: 300ms) - ⏳ TBD
- Error rate: [Por Completar]%
- Status: [Por Completar]

#### 2. Position
- Requests: [Por Completar]
- Latencia promedio: [Por Completar]ms (SLO p50: 400ms) - ⏳ TBD
- Error rate: [Por Completar]%
- Status: [Por Completar]

#### 3. Portfolio Dashboard Card
- Requests: [Por Completar]
- Latencia promedio: [Por Completar]ms (SLO p50: 500ms) - ⏳ TBD
- Error rate: [Por Completar]%
- Status: [Por Completar]

#### 4. Returns
- Requests: [Por Completar]
- Latencia promedio: [Por Completar]ms (SLO p50: 400ms) - ⏳ TBD
- Error rate: [Por Completar]%
- Status: [Por Completar]

#### 5. Investment TWR
- Requests: [Por Completar]
- Latencia promedio: [Por Completar]ms (SLO p50: 600ms) - ⏳ TBD
- Error rate: [Por Completar]%
- Status: [Por Completar]

#### 6. Catalogs
- Requests: [Por Completar]
- Latencia promedio: [Por Completar]ms (SLO p50: 200ms) - ⏳ TBD
- Error rate: [Por Completar]%
- Status: [Por Completar]

**Análisis**:
[Por Completar]

**Hallazgos**:
- [ ] Todos los pasos cumplen SLO p50
- [ ] [X] pasos no cumplen SLO - **CRÍTICO**
- [ ] Errores consistentes en algún endpoint - **INVESTIGAR**

---

## Códigos HTTP Verificados

| Código | Esperado | Encontrado | Status |
|--------|----------|------------|--------|
| 200 | OK | ✓ | [Por Completar] |
| 400 | Bad Request | ✓ | [Por Completar] |
| 401 | Unauthorized | ✓ | [Por Completar] |
| 403 | Forbidden | ✓ | [Por Completar] |
| 404 | Not Found | ✓ | [Por Completar] |

---

## Hallazgos Críticos

[Por Completar - Listar aquí cualquier incumplimiento de SLO]

### Hallazgo #1: [Título]

**Severidad**: 🔴 CRÍTICO  
**Escenario**: [Escenario A/B/C/D]  
**Endpoint**: [URL]  
**Descripción**: [Descripción]  
**Impacto**: [Impacto en usuarios]  
**Causa Raíz (Hipótesis)**: [Posible causa]  
**Recomendación**: [Acción sugerida]  

---

## Hallazgos de Advertencia

[Por Completar - Listar aquí cualquier comportamiento anómalo pero no crítico]

---

## Recomendaciones

1. [Por Completar]
2. [Por Completar]
3. [Por Completar]

---

## Próximos Pasos

- [ ] Investigar causas raíces de hallazgos críticos
- [ ] Optimizar endpoints con menor rendimiento
- [ ] Re-ejecutar pruebas después de optimizaciones
- [ ] Validar SLOs en ambiente de producción

---

## Anexos

### A. Logs de Ejecución

[Por Completar]

### B. Gráficos de Latencia

[Por Completar - Agregar screenshots/gráficos de k6 si aplica]

### C. Configuración de Test

- Herramienta: k6
- Versión: [Por Completar]
- Ambiente: QA
- Fecha: [Por Completar]

