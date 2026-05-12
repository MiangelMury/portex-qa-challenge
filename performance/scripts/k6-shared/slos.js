/**
 * Definición centralizada de SLOs (Service Level Objectives) - 2.1
 * Cada endpoint tiene thresholds para p50, p95, p99
 * Validación de códigos HTTP esperados
 */

import { Trend, Counter, Rate } from 'k6/metrics';
import { check } from 'k6';

/**
 * SLOs por endpoint según requisito 2.1
 * Formato: endpoint -> { p50, p95, p99 } en ms
 */
export const slos = {
  portfolioDetail: {
    name: 'GET /v1/wt-portfolio-real/portfolio/detail',
    p50: 300,
    p95: 800,
    p99: 1500,
  },
  position: {
    name: 'GET /v1/wt-portfolio-real/position',
    p50: 400,
    p95: 1000,
    p99: 2000,
  },
  portfolioDashboardCard: {
    name: 'GET /v1/wt-portfolio-real/portfolio/dashboard/card',
    p50: 500,
    p95: 1200,
    p99: 2500,
  },
  returns: {
    name: 'GET /v1/wt-returns/returns',
    p50: 400,
    p95: 1000,
    p99: 2000,
  },
  investmentTwr: {
    name: 'GET /v1/wt-returns/investment/twr',
    p50: 600,
    p95: 1500,
    p99: 3000,
  },
  catalogs: {
    name: 'GET /api/v1/catalog/catalogs',
    p50: 200,
    p95: 500,
    p99: 1000,
  },
};

/**
 * Códigos HTTP esperados según 2.1
 */
export const expectedHttpCodes = [200, 400, 401, 403, 404];

/**
 * Metricas personalizadas por endpoint (declaradas en init context)
 */
const customMetrics = {};

// Crea métricas para cada endpoint en init context
Object.entries(slos).forEach(([key, slo]) => {
  customMetrics[key] = {
    // Trend para latencias
    latency: new Trend(`${key}_latency`, { percentiles: [0.5, 0.95, 0.99] }),

    // Contadores para status codes
    statusCodes: {},

    // Rate para errores
    errorRate: new Rate(`${key}_error_rate`),

    // Rate para SLOs incumplidos
    sloViolation: new Rate(`${key}_slo_violation`),

    // SLO específico: p50, p95, p99
    sloP50: new Trend(`${key}_slo_p50`),
    sloP95: new Trend(`${key}_slo_p95`),
    sloP99: new Trend(`${key}_slo_p99`),
  };

  expectedHttpCodes.forEach((code) => {
    customMetrics[key].statusCodes[code] = new Counter(`${key}_http_${code}`);
  });
});

export function initializeMetrics() {
  // Métricas ya se crearon en init context, esta función se mantiene por compatibilidad
  // pero no hace nada
}

/**
 * Valida respuesta contra SLOs
 * @param {object} response - Respuesta HTTP de k6
 * @param {string} endpointKey - Clave de endpoint (ej: 'portfolioDetail')
 * @returns {object} - Resultado de validación { pass, sloStatus, latency, httpCode }
 */
export function validateResponse(response, endpointKey) {
  const slo = slos[endpointKey];
  if (!slo) {
    throw new Error(`SLO no definido para endpoint: ${endpointKey}`);
  }

  const latency = response.timings.duration || 0;
  const httpCode = response.status;

  // Registra métrica de latencia
  if (customMetrics[endpointKey]) {
    customMetrics[endpointKey].latency.add(latency);
    customMetrics[endpointKey].statusCodes[httpCode]?.add(1);
  }

  // Valida código HTTP esperado
  const httpCodeValid = expectedHttpCodes.includes(httpCode);

  // Valida SLOs
  const p50Valid = latency <= slo.p50;
  const p95Valid = latency <= slo.p95;
  const p99Valid = latency <= slo.p99;

  // Considera error si código HTTP no es esperado O es 5xx
  const isError = !httpCodeValid || (httpCode >= 500 && httpCode < 600);

  if (customMetrics[endpointKey]) {
    customMetrics[endpointKey].errorRate.add(isError ? 1 : 0);

    // Marca SLO como violado si p95 > umbral (criterio principal)
    const sloViolated = !p95Valid;
    customMetrics[endpointKey].sloViolation.add(sloViolated ? 1 : 0);
  }

  // Retorna análisis detallado
  return {
    pass: httpCodeValid && !isError,
    sloStatus: {
      p50: { met: p50Valid, actual: latency, threshold: slo.p50 },
      p95: { met: p95Valid, actual: latency, threshold: slo.p95 },
      p99: { met: p99Valid, actual: latency, threshold: slo.p99 },
    },
    latency,
    httpCode,
    isError,
  };
}

/**
 * Ejecuta validaciones via check() para reporte de k6
 * @param {object} response - Respuesta HTTP
 * @param {string} endpointKey - Clave del endpoint
 * @returns {boolean} - Si todas las validaciones pasaron
 */
export function checkResponse(response, endpointKey) {
  const validation = validateResponse(response, endpointKey);
  const slo = slos[endpointKey];

  return check(response, {
    [`${slo.name} - HTTP code in expected`]: (r) => expectedHttpCodes.includes(r.status),
    [`${slo.name} - p95 < ${slo.p95}ms`]: () => validation.sloStatus.p95.met,
    [`${slo.name} - No 5xx errors`]: (r) => !(r.status >= 500),
  });
}

/**
 * Obtiene métricas agregadas para un endpoint
 * @param {string} endpointKey - Clave del endpoint
 * @returns {object} - Métricas de k6 aggregadas
 */
export function getEndpointMetrics(endpointKey) {
  return customMetrics[endpointKey] || null;
}

/**
 * Obtiene todos los SLOs
 * @returns {object} - Objeto con todos los SLOs
 */
export function getAllSlos() {
  return slos;
}

/**
 * Obtiene SLO para un endpoint específico
 * @param {string} endpointKey - Clave del endpoint
 * @returns {object} - SLO del endpoint
 */
export function getSlo(endpointKey) {
  return slos[endpointKey] || null;
}

export default {
  slos,
  expectedHttpCodes,
  initializeMetrics,
  validateResponse,
  checkResponse,
  getEndpointMetrics,
  getAllSlos,
  getSlo,
};