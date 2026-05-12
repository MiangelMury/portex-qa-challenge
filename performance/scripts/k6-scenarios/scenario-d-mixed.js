
/**
 * ESCENARIO D: Flujo Mixto Concurrente
 * 
 * Objetivo: Validar SLOs de 6 endpoints bajo carga mixta concurrente
 * - 50 usuarios ejecutando flujo secuencial
 * - Duración: 5 minutos
 * - Flujo:
 *   1. GET /portfolio/detail → SLO p50 < 300ms
 *   2. GET /position → SLO p50 < 400ms
 *   3. GET /portfolio/dashboard/card → SLO p50 < 500ms
 *   4. GET /returns → SLO p50 < 400ms
 *   5. GET /investment/twr → SLO p50 < 600ms
 *   6. GET /catalogs → SLO p50 < 200ms
 * 
 * Ejecución:
 * k6 run scenario-d-mixed.js \
 *   --env CLIENT_ID=xxx \
 *   --env CLIENT_SECRET=xxx \
 *   --env OFFICE_ID=xxx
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

// Configuración de test
export const options = {
  vus: config.test.scenarioD.vus,
  duration: config.test.scenarioD.duration,
  
  thresholds: {
    'http_req_duration{scenario:mixed}': ['p(95) < 2000'],
    'http_req_failed{scenario:mixed}': ['rate < 0.05'],
  },
};

// Registro de métricas del flujo
let flowMetrics = [];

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

export function setup() {
  initializeMetrics();
  
  if (!CLIENT_ID || !CLIENT_SECRET) {
    throw new Error('CLIENT_ID y CLIENT_SECRET son requeridos. Use: --env CLIENT_ID=xxx --env CLIENT_SECRET=xxx');
  }

  // Genera token una sola vez para compartir entre todas las VUs
  const token = getAuthToken();
  console.log(`✓ Autenticación exitosa. Token generado una vez y compartido entre todas las VUs.`);

  return { 
    startTime: new Date().getTime(),
    flowCount: 0,
    authToken: token
  };
}

/**
 * Test principal - Ejecuta flujo completo de 6 endpoints
 */
export default function (setupData) {
  const flowStart = new Date().getTime();
  const flowResults = [];

  // Define la secuencia del flujo mixto
  const flowSequence = [
    { key: 'portfolioDetail', name: 'Portfolio Detail' },
    { key: 'position', name: 'Position' },
    { key: 'portfolioDashboardCard', name: 'Dashboard Card' },
    { key: 'returns', name: 'Returns' },
    { key: 'investmentTwr', name: 'Investment TWR' },
    { key: 'catalogs', name: 'Catalogs' },
  ];

  // Construye headers con el token compartido
  const headers = {
    'Authorization': `Bearer ${setupData.authToken}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  // Ejecuta cada endpoint del flujo
  for (const endpoint of flowSequence) {
    const stepStart = new Date().getTime();
    const slo = slos[endpoint.key];
    const url = getEndpointUrl(endpoint.key);

    // Request
    const response = http.get(url, { 
      headers, 
      tags: { 
        scenario: 'mixed', 
        step: endpoint.key,
      }
    });

    // Validación
    const validation = checkResponse(response, endpoint.key);
    const stepLatency = response.timings.duration;
    const stepDuration = new Date().getTime() - stepStart;

    // Registra resultado del paso
    flowResults.push({
      step: endpoint.name,
      key: endpoint.key,
      latency: stepLatency,
      httpCode: response.status,
      sloExpected: slo.p50,
      sloMet: stepLatency <= slo.p50,
      success: response.status === 200,
    });

    // Log si SLO se incumple
    if (stepLatency > slo.p50) {
      console.log(
        `⚠ Paso ${endpoint.name}: SLO p50 incumplido - ${stepLatency.toFixed(2)}ms > ${slo.p50}ms`
      );
    }

    // Think time entre pasos
    sleep(0.3);
  }

  // Calcula latencia total del flujo
  const flowEnd = new Date().getTime();
  const flowDuration = flowEnd - flowStart;

  // Registra flujo completo
  flowMetrics.push({
    flowNumber: ++setupData.flowCount,
    duration: flowDuration,
    steps: flowResults,
    successful: flowResults.every(s => s.success),
    allSlosMet: flowResults.every(s => s.sloMet),
  });

  // Think time entre flujos
  sleep(1);
}

/**
 * Teardown - Analiza resultados del flujo mixto
 */
export function teardown(setupData) {
  const endTime = new Date().getTime();
  const duration = (endTime - setupData.startTime) / 1000;

  // Calcula estadísticas
  const totalFlows = flowMetrics.length;
  const successfulFlows = flowMetrics.filter(f => f.successful).length;
  const flowsWithAllSlosMet = flowMetrics.filter(f => f.allSlosMet).length;
  const avgFlowDuration = flowMetrics.length > 0 
    ? (flowMetrics.reduce((sum, f) => sum + f.duration, 0) / flowMetrics.length) 
    : 0;

  // Estadísticas por paso
  const stepStats = {};
  flowMetrics.forEach((flow) => {
    flow.steps.forEach((step) => {
      if (!stepStats[step.key]) {
        stepStats[step.key] = {
          name: step.step,
          count: 0,
          totalLatency: 0,
          maxLatency: 0,
          minLatency: Infinity,
          sloMetCount: 0,
          errorCount: 0,
        };
      }

      stepStats[step.key].count++;
      stepStats[step.key].totalLatency += step.latency;
      stepStats[step.key].maxLatency = Math.max(stepStats[step.key].maxLatency, step.latency);
      stepStats[step.key].minLatency = Math.min(stepStats[step.key].minLatency, step.latency);
      stepStats[step.key].sloMetCount += step.sloMet ? 1 : 0;
      stepStats[step.key].errorCount += step.success ? 0 : 1;
    });
  });

  console.log(`\n${'='.repeat(70)}`);
  console.log('ESCENARIO D - FLUJO MIXTO CONCURRENTE');
  console.log(`${'='.repeat(70)}`);
  console.log(`Duración total: ${duration.toFixed(2)}s`);
  console.log(`Usuarios concurrentes: ${config.test.scenarioD.vus}`);
  console.log(`Flujos completados: ${totalFlows}`);
  console.log(`Flujos exitosos: ${successfulFlows}/${totalFlows}`);
  console.log(`Flujos con todos los SLOs cumplidos: ${flowsWithAllSlosMet}/${totalFlows}`);
  console.log(`Duración promedio por flujo: ${avgFlowDuration.toFixed(2)}ms`);

  console.log(`\n${'Paso'.padEnd(20)} | ${'Count'.padEnd(6)} | ${'Avg Lat. (ms)'.padEnd(14)} | ${'SLO p50 (ms)'.padEnd(13)} | ${'SLOs Met'.padEnd(9)} | ${'Errors'}`);
  console.log('-'.repeat(85));

  Object.entries(stepStats).forEach(([key, stats]) => {
    const avgLatency = stats.totalLatency / stats.count;
    const sloPercentage = ((stats.sloMetCount / stats.count) * 100).toFixed(1);
    const slo = slos[key];
    
    const marker = stats.errorCount > 0 ? ` ⚠ ${stats.errorCount}` : '';
    console.log(
      `${stats.name.padEnd(20)} | ${stats.count.toString().padEnd(6)} | ${avgLatency.toFixed(2).padEnd(14)} | ${slo.p50.toString().padEnd(13)} | ${sloPercentage.padEnd(9)}% | ${marker}`
    );
  });

  console.log(`\n${'='.repeat(70)}\n`);

  // Resumen de SLO Compliance
  console.log(`RESUMEN DE SLO COMPLIANCE (2.1):`);
  console.log(`${'='.repeat(70)}`);
  
  Object.entries(stepStats).forEach(([key, stats]) => {
    const slo = slos[key];
    const avgLatency = stats.totalLatency / stats.count;
    const status = avgLatency <= slo.p50 ? '✓ CUMPLE' : '✗ INCUMPLE';
    console.log(
      `${stats.name.padEnd(30)} | Avg: ${avgLatency.toFixed(2)}ms | SLO: ${slo.p50}ms | ${status}`
    );
  });

  console.log(`${'='.repeat(70)}\n`);
}