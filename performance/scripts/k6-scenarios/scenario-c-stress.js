/**
 * ESCENARIO C: Estrés hasta Punto de Quiebre
 * 
 * Objetivo: Encontrar punto de quiebre y documentar a qué concurrencia se incumple SLO
 * - Inicia: 10 usuarios
 * - Incrementa: +10 usuarios cada 30 segundos
 * - Criterio de parada: error rate > 5% O latencia p95 > 3x baseline
 * - Endpoint: GET /v1/wt-portfolio-real/portfolio/dashboard/card
 * - Valida SLO 2.1: p50 < 500ms, p95 < 1.2s, p99 < 2.5s
 * - Documenta: Nivel de quiebre, tasa de error, latencia en quiebre
 * 
 * Ejecución:
 * k6 run scenario-c-stress.js \
 *   --env CLIENT_ID=xxx \
 *   --env CLIENT_SECRET=xxx \
 *   --env INVESTMENT_ACCOUNT=xxx \
 *   --env OFFICE_ID=xxx \
 *   --env DATE=xxx \
 *   --env PERIOD=xxx \
 *   --env CARD_TYPE=xxx
 */

import http from 'k6/http';
import { sleep, check } from 'k6';
import { config, getEndpointUrl } from '../k6-shared/config.js';

import { slos, initializeMetrics, checkResponse } from '../k6-shared/slos.js';

// Configuración desde variables de entorno
const CLIENT_ID = __ENV.CLIENT_ID || '';
const CLIENT_SECRET = __ENV.CLIENT_SECRET || '';
const KEYCLOAK_URL = __ENV.KEYCLOAK_URL || 'https://accounts-qa.infosel.com';
const REALM = __ENV.REALM || 'wealth-tech';
const INVESTMENT_ACCOUNT = __ENV.INVESTMENT_ACCOUNT || '135587';
const OFFICE_ID = __ENV.OFFICE_ID || 'DMOS';
const DATE = __ENV.DATE || '2025-01-31';
const PERIOD = __ENV.PERIOD || 'M';
const CARD_TYPE = __ENV.CARD_TYPE || 'market';

// Obtener token de autenticación
function getAuthToken() {
  const tokenUrl = `${KEYCLOAK_URL}/auth/realms/${REALM}/protocol/openid-connect/token`;
  const payload = {
    grant_type: 'client_credentials',
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
  };

  const params = {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  };

  const response = http.post(tokenUrl, payload, params);

  if (response.status !== 200) {
    throw new Error(`Error obteniendo token: ${response.status} - ${response.body}`);
  }

  const data = JSON.parse(response.body);
  return data.access_token;
}

// Configuración: Escalada de carga
export const options = {
  executor: 'ramping-vus',
  stages: generateStages(),
  
  thresholds: {
    'http_req_duration{scenario:stress}': ['p(95) < 2500'], // Umbral relajado para estrés
    'http_req_failed{scenario:stress}': ['rate < 0.10'], // Más tolerante en estrés
  },
};

/**
 * Genera stages dinámicos de escalada
 * 10 usuarios iniciales, +10 cada 30s hasta max 1000
 */
function generateStages() {
  const stages = [];
  const stressCfg = config.test.scenarioC;
  
  for (let vus = stressCfg.initialVus; vus <= stressCfg.maxVus; vus += stressCfg.incrementVus) {
    stages.push({
      duration: stressCfg.incrementInterval,
      target: vus,
    });
  }
  
  return stages;
}

let baselineLatency = 0;
let phaseMetrics = {}; // Registra métricas por fase (VU level)
let breakpointDetected = false;
let breakpointLevel = 0;
let breakpointReason = '';

export function setup() {
  initializeMetrics();
  
  if (!CLIENT_ID || !CLIENT_SECRET) {
    throw new Error('CLIENT_ID y CLIENT_SECRET son requeridos. Use: --env CLIENT_ID=xxx --env CLIENT_SECRET=xxx');
  }

  if (!INVESTMENT_ACCOUNT || !OFFICE_ID) {
    throw new Error('INVESTMENT_ACCOUNT y OFFICE_ID son requeridos. Use: --env INVESTMENT_ACCOUNT=xxx --env OFFICE_ID=xxx');
  }

  // Obtiene token una sola vez para compartir entre todas las VUs
  try {
    const token = getAuthToken();
    console.log(`✓ Autenticación exitosa. Token generado una vez y compartido entre todas las VUs.`);
    return { 
      startTime: new Date().getTime(),
      phaseMetrics: {},
      authToken: token
    };
  } catch (error) {
    throw new Error(`Error obteniendo token de autenticación: ${error.message}`);
  }
}

/**
 * Test principal - Escalada incremental de carga
 */
export default function (setupData) {
  const endpointKey = 'portfolioDashboardCard';
  const slo = slos[endpointKey];
  const baseUrl = getEndpointUrl('portfolioDashboardCard');
  const queryParams = new URLSearchParams({
    investmentAccount: INVESTMENT_ACCOUNT,
    date: DATE,
    period: PERIOD,
    cardType: CARD_TYPE,
  });
  const url = `${baseUrl}?${queryParams.toString()}`;
  const stressCfg = config.test.scenarioC;

  // Construye headers con el token compartido
  const headers = {
    'Authorization': `Bearer ${setupData.authToken}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Investment_office_id': OFFICE_ID,
  };

  // Ejecuta request
  const response = http.get(url, { 
    headers, 
    tags: { scenario: 'stress', vus: __VU.toString() }
  });

  // Valida respuesta
  const validation = checkResponse(response, endpointKey);
  
  const latency = response.timings.duration;
  const isError = response.status >= 400;

  // Registra baseline en primeros 10 VUs
  if (__VU <= stressCfg.initialVus && baselineLatency === 0) {
    baselineLatency = latency;
  }

  // Registra métricas por nivel de VUs
  if (!phaseMetrics[__VU]) {
    phaseMetrics[__VU] = {
      totalRequests: 0,
      totalLatency: 0,
      errors: 0,
      maxLatency: 0,
      minLatency: Infinity,
    };
  }

  phaseMetrics[__VU].totalRequests++;
  phaseMetrics[__VU].totalLatency += latency;
  phaseMetrics[__VU].errors += isError ? 1 : 0;
  phaseMetrics[__VU].maxLatency = Math.max(phaseMetrics[__VU].maxLatency, latency);
  phaseMetrics[__VU].minLatency = Math.min(phaseMetrics[__VU].minLatency, latency);

  // Detecta punto de quiebre
  if (!breakpointDetected) {
    const errorRate = phaseMetrics[__VU].errors / phaseMetrics[__VU].totalRequests;
    const avgLatency = phaseMetrics[__VU].totalLatency / phaseMetrics[__VU].totalRequests;
    const latencyDegradation = baselineLatency > 0 
      ? avgLatency / baselineLatency 
      : 1;

    // Criterios de parada
    if (errorRate > stressCfg.errorRateThreshold) {
      breakpointDetected = true;
      breakpointLevel = __VU;
      breakpointReason = `Error rate > ${stressCfg.errorRateThreshold * 100}% (actual: ${(errorRate * 100).toFixed(2)}%)`;
    } else if (latencyDegradation > stressCfg.latencyDegradationFactor) {
      breakpointDetected = true;
      breakpointLevel = __VU;
      breakpointReason = `Latencia p95 > ${stressCfg.latencyDegradationFactor}x baseline (actual: ${latencyDegradation.toFixed(2)}x)`;
    } else if (avgLatency > slo.p95) {
      breakpointDetected = true;
      breakpointLevel = __VU;
      breakpointReason = `SLO p95 incumplido: ${avgLatency.toFixed(2)}ms > ${slo.p95}ms`;
    }
  }

  sleep(0.3);
}

/**
 * Teardown - Analiza resultados y documenta punto de quiebre
 */
export function teardown(setupData) {
  const endTime = new Date().getTime();
  const duration = (endTime - setupData.startTime) / 1000;

  // Agrupa métricas por escalada
  const escaladaMetrics = [];
  Object.entries(phaseMetrics).forEach(([vus, metrics]) => {
    const avgLatency = metrics.totalLatency / metrics.totalRequests;
    const errorRate = (metrics.errors / metrics.totalRequests) * 100;
    
    escaladaMetrics.push({
      vus: parseInt(vus),
      avgLatency: avgLatency.toFixed(2),
      errorRate: errorRate.toFixed(2),
      totalRequests: metrics.totalRequests,
      errors: metrics.errors,
    });
  });

  // Ordena por VUs
  escaladaMetrics.sort((a, b) => a.vus - b.vus);

  console.log(`\n${'='.repeat(60)}`);
  console.log('ESCENARIO C - ESTRÉS HASTA PUNTO DE QUIEBRE');
  console.log(`${'='.repeat(60)}`);
  console.log(`Duración total: ${duration.toFixed(2)}s`);
  console.log(`Endpoint: /v1/wt-portfolio-real/portfolio/dashboard/card?investmentAccount=${INVESTMENT_ACCOUNT}&date=${DATE}&period=${PERIOD}&cardType=${CARD_TYPE}`);
  console.log(`SLO esperado (p95): < ${slos.portfolioDashboardCard.p95}ms`);
  console.log(`\nLatencia Baseline (10 VUs): ${baselineLatency.toFixed(2)}ms`);
  
  console.log(`\nEscalada de Carga:`);
  console.log(`${'VUs'.padEnd(6)} | ${'Latencia (ms)'.padEnd(15)} | ${'Error Rate %'.padEnd(14)} | ${'Total Req.'.padEnd(12)} | ${'Errors'}`);
  console.log('-'.repeat(70));
  
  escaladaMetrics.forEach((metric) => {
    const marker = breakpointLevel === metric.vus ? ' ← QUIEBRE' : '';
    console.log(
      `${metric.vus.toString().padEnd(6)} | ${metric.avgLatency.padEnd(15)} | ${metric.errorRate.padEnd(14)} | ${metric.totalRequests.toString().padEnd(12)} | ${metric.errors}${marker}`
    );
  });

  console.log(`\n${'='.repeat(60)}`);
  
  if (breakpointDetected) {
    console.log(`❌ PUNTO DE QUIEBRE DETECTADO`);
    console.log(`   Nivel: ${breakpointLevel} usuarios concurrentes`);
    console.log(`   Razón: ${breakpointReason}`);
    console.log(`   Acción: Degradación significativa del servicio`);
  } else {
    console.log(`⚠ No se detectó punto de quiebre dentro del rango de carga (hasta ${Math.max(...escaladaMetrics.map(m => m.vus))} VUs)`);
  }
  
  console.log(`${'='.repeat(60)}\n`);
}