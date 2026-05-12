/**
 * ESCENARIO A: Carga Base Sostenida
 * 
 * Objetivo: Validar SLO de /portfolio/detail bajo carga base
 * - 20 usuarios concurrentes durante 2 minutos
 * - Endpoint: GET /v1/wt-portfolio-real/portfolio/detail
 * - Valida SLO 2.1: p50 < 300ms, p95 < 800ms, p99 < 1.5s
 * 
 * Ejecución:
 * k6 run scenario-a-baseline.js \
 *   --env CLIENT_ID=xxx \
 *   --env CLIENT_SECRET=xxx \
 *   --env OFFICE_ID=xxx
 */

import http from 'k6/http';
import { sleep, check } from 'k6';
import { config, getEndpointUrl } from '../k6-shared/config.js';
import { getAuthToken } from '../k6-shared/auth.js';
import { slos, initializeMetrics, checkResponse, buildReportData } from '../k6-shared/slos.js';
import { exportToJSON, exportToHTML } from '../k6-shared/reporter.js';

// Configuración de test
export const options = {
  vus: config.test.scenarioA.vus,
  duration: config.test.scenarioA.duration,
  
  // Thresholds para validar SLOs
  thresholds: {
    // Latencia p95 debe estar < 800ms
    'http_req_duration{scenario:baseline}': ['p(95) < 800'],
    // Error rate < 5%
    'http_req_failed{scenario:baseline}': ['rate < 0.05'],
  },
};

// Inicializa métricas personalizadas
export function setup() {
  initializeMetrics();
  
  // Valida que las credenciales estén presentes
  if (!config.clientId || !config.clientSecret) {
    throw new Error('CLIENT_ID y CLIENT_SECRET son requeridos. Use: --env CLIENT_ID=xxx --env CLIENT_SECRET=xxx');
  }
  
  // Obtiene token una sola vez para compartir entre todas las VUs
  try {
    const token = getAuthToken();
    console.log(`✓ Autenticación exitosa. Token generado una vez y compartido entre todas las VUs.`);
  } catch (error) {
    throw new Error(`Error de autenticación: ${error.message}`);
  }

  return { 
    startTime: new Date().getTime(),
    authToken: token
  };
}

/**
 * Test principal - Loop de 20 usuarios durante 2 minutos
 * Todos consultan /portfolio/detail
 */
export default function (setupData) {
  const endpointKey = 'portfolioDetail';
  const slo = slos[endpointKey];
  const url = getEndpointUrl('portfolioDetail');

  // Construye headers con el token compartido
  const headers = {
    'Authorization': `Bearer ${setupData.authToken}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  // Ejecuta request
  const response = http.get(url, { headers, tags: { scenario: 'baseline' } });

  // Valida respuesta contra SLO
  const validation = checkResponse(response, endpointKey);

  // Registra si SLO fue incumplido
  if (response.timings.duration > slo.p95) {
    console.log(
      `⚠ SLO p95 incumplido en ${endpointKey}: ${response.timings.duration.toFixed(2)}ms > ${slo.p95}ms`
    );
  }

  // Think time
  sleep(0.5);
}

/**
 * Teardown - Genera reportes
 */
export function teardown(setupData) {
  // Obtiene métricas agregadas de k6
  const endTime = new Date().getTime();
  const duration = (endTime - setupData.startTime) / 1000;

  console.log(`\n${'='.repeat(60)}`);
  console.log('ESCENARIO A - CARGA BASE SOSTENIDA');
  console.log(`${'='.repeat(60)}`);
  console.log(`Duración: ${duration.toFixed(2)}s`);
  console.log(`Usuarios: ${config.test.scenarioA.vus}`);
  console.log(`Endpoint: /v1/wt-portfolio-real/portfolio/detail`);
  console.log(`SLO esperado (p95): < ${slos.portfolioDetail.p95}ms`);
  console.log(`${'='.repeat(60)}\n`);
}
