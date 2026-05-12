/**
 * ESCENARIO B: Pico de Concurrencia
 *
 * Objetivo: Validar SLO de /position bajo spike + medir degradación
 * - Rampa 1 -> 80 usuarios en 30s
 * - Sostenido 80 usuarios por 1 minuto
 * - Endpoint: GET /v1/wt-portfolio-real/position
 * - Valida SLO 2.1: p50 < 400ms, p95 < 1s, p99 < 2s
 * - Documenta degradación: (latencia_pico - latencia_base) / latencia_base
 *
 * Ejecución:
 * k6 run scenario-b-spike.js \
 *   --env CLIENT_ID=xxx \
 *   --env CLIENT_SECRET=xxx \
 *   --env OFFICE_ID=xxx
 */

import http from 'k6/http';
import { sleep, check } from 'k6';
import { config, getEndpointUrl } from '../k6-shared/config.js';
import { slos, checkResponse } from '../k6-shared/slos.js';

// Configuración desde variables de entorno
const CLIENT_ID = __ENV.CLIENT_ID || config.clientId;
const CLIENT_SECRET = __ENV.CLIENT_SECRET || config.clientSecret;
const OFFICE_ID = __ENV.OFFICE_ID || config.officeId;
const API_BASE_URL = __ENV.API_BASE_URL || config.apiBaseUrl;
const KEYCLOAK_URL = __ENV.KEYCLOAK_URL || config.keycloakUrl;
const REALM = __ENV.REALM || config.realm;

// Configuración de test con escalada
export const options = {
  stages: config.test.scenarioB.stages,

  // Thresholds para validar SLOs
  thresholds: {
    'http_req_duration{scenario:spike}': [
      'p(50) < 400',
      'p(95) < 1000',
      'p(99) < 2000'
    ],
    'http_req_failed{scenario:spike}': ['rate < 0.05'],
    // Errores 5xx deben ser mínimos (tasa de error < 1%)
    'http_req_failed{status:5xx}': ['rate < 0.01'],
  },
};

let baselineLatency = 0;
let peakLatency = 0;
let peakLatencyCount = 0;

// Obtener token de autenticación (mismo método que scenario-a-baseline-simple.js)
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

export function setup() {
  if (!CLIENT_ID || !CLIENT_SECRET) {
    throw new Error('CLIENT_ID y CLIENT_SECRET son requeridos');
  }

  // Obtiene token una sola vez para compartir entre todas las VUs
  try {
    const token = getAuthToken();
    console.log(`✓ Autenticación exitosa. Token generado una vez y compartido entre todas las VUs.`);
    return {
      startTime: new Date().getTime(),
      authToken: token
    };
  } catch (error) {
    throw new Error(`Error obteniendo token de autenticación: ${error.message}`);
  }
}

/**
 * Test principal - Ejecuta requests a /position durante todas las fases
 */
export default function (setupData) {
  const endpointKey = 'position';
  const slo = slos[endpointKey];
  const url = getEndpointUrl('position');

  // Construye query parameters
  const fullUrl = `${url}?date=2025-01-31&marketType=RF&investmentAccount=135587&page=1&pageSize=10`;

  // Construye headers con el token compartido
  const headers = {
    'Authorization': `Bearer ${setupData.authToken}`,
    'Investment_office_id': OFFICE_ID,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  // Ejecuta request
  const response = http.get(fullUrl, {
    headers,
    tags: { scenario: 'spike', phase: __VU > 10 ? 'peak' : 'ramp' }
  });

  // Valida respuesta
  const validation = checkResponse(response, endpointKey);

  const latency = response.timings.duration;

  // Registra latencia de baseline (primeros 10 VUs en fase ramp)
  if (__VU <= 10 && baselineLatency === 0) {
    baselineLatency = latency;
  }

  // Registra latencia de pico (fase peak - 80 VUs)
  if (__VU > 10) {
    peakLatency += latency;
    peakLatencyCount++;
  }

  sleep(0.5);
}

/**
 * Teardown - Calcula degradación y genera reporte
 */
export function teardown(setupData) {
  const avgPeakLatency = peakLatencyCount > 0 ? peakLatency / peakLatencyCount : 0;
  const degradation = baselineLatency > 0
    ? ((avgPeakLatency - baselineLatency) / baselineLatency) * 100
    : 0;

  const endTime = new Date().getTime();
  const duration = (endTime - setupData.startTime) / 1000;

  console.log(`\n${'='.repeat(60)}`);
  console.log('ESCENARIO B - PICO DE CONCURRENCIA');
  console.log(`${'='.repeat(60)}`);
  console.log(`Duración total: ${duration.toFixed(2)}s`);
  console.log(`Fase 1 - Rampa: 1 -> 80 usuarios (30s)`);
  console.log(`Fase 2 - Sostenido: 80 usuarios (1m)`);
  console.log(`Fase 3 - Ramp down: 80 -> 0 usuarios (10s)`);
  console.log(`\nEndpoint: /v1/wt-portfolio-real/position`);
  console.log(`SLO esperado: p50 < ${slos.position.p50}ms, p95 < ${slos.position.p95}ms, p99 < ${slos.position.p99}ms`);
  console.log(`\nLatencia Baseline (10 VUs): ${baselineLatency.toFixed(2)}ms`);
  console.log(`Latencia Pico (80 VUs): ${avgPeakLatency.toFixed(2)}ms`);
  console.log(`Degradación: ${degradation.toFixed(2)}%`);

  if (degradation > 50) {
    console.log(`⚠ ALERTA: Degradación significativa (> 50%) detectada`);
  }

  console.log(`${'='.repeat(60)}\n`);
}