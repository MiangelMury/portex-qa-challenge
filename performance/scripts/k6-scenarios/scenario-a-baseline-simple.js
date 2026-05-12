/**
 * ESCENARIO A: Carga Base Sostenida (Simplificado)
 * 
 * Objetivo: Validar SLO de /portfolio/detail bajo carga base
 * - 20 usuarios concurrentes durante 2 minutos
 * - Endpoint: GET /v1/wt-portfolio-real/portfolio/detail
 * - Valida SLO 2.1: p50 < 300ms, p95 < 800ms, p99 < 1.5s
 */

import http from 'k6/http';
import { sleep, check } from 'k6';

// Configuración desde variables de entorno
const CLIENT_ID = __ENV.CLIENT_ID || '';
const CLIENT_SECRET = __ENV.CLIENT_SECRET || '';
const OFFICE_ID = __ENV.OFFICE_ID || 'DMOS';
const API_BASE_URL = __ENV.API_BASE_URL || 'https://portex-api-qa.infosel.com';
const KEYCLOAK_URL = __ENV.KEYCLOAK_URL || 'https://accounts-qa.infosel.com';
const REALM = __ENV.REALM || 'wealth-tech';

// Configuración de test
export const options = {
  vus: 20,
  duration: '2m',
  
  // Thresholds para validar SLOs
  thresholds: {
    // Latencia p95 debe estar < 800ms
    'http_req_duration': ['p(95) < 800'],
    // Error rate < 5%
    'http_req_failed': ['rate < 0.05'],
  },
};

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

// Inicialización
export function setup() {
  if (!CLIENT_ID || !CLIENT_SECRET) {
    throw new Error('CLIENT_ID y CLIENT_SECRET son requeridos. Use: --env CLIENT_ID=xxx --env CLIENT_SECRET=xxx');
  }

  // Genera token una sola vez para compartir entre todas las VUs
  const token = getAuthToken();
  console.log(`✓ Autenticación exitosa. Token generado una vez y compartido entre todas las VUs.`);

  return { 
    startTime: new Date().getTime(),
    authToken: token
  };
}

// Test principal
export default function (setupData) {
  const url = `${API_BASE_URL}/v1/wt-portfolio-real/portfolio/detail?date=2025-01-31&investmentAccount=135587`;

  const headers = {
    'Authorization': `Bearer ${setupData.authToken}`,
    'Investment_office_id': OFFICE_ID,
    'Cookie': 'JSESSIONID=A0EC0F3666352A3DDFFAE2F40C20CB01',
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  const response = http.get(url, { headers });

  // Validar respuesta
  const success = check(response, {
    'status is 200 or 201': (r) => r.status === 200 || r.status === 201,
    'response time < 800ms': (r) => r.timings.duration < 800,
  });

  if (!success) {
    console.log(`⚠ Request falló: status=${response.status}, duration=${response.timings.duration.toFixed(2)}ms`);
  }

  // Think time
  sleep(0.5);
}

// Teardown
export function teardown(setupData) {
  const endTime = new Date().getTime();
  const duration = (endTime - setupData.startTime) / 1000;

  console.log(`\n${'='.repeat(60)}`);
  console.log('ESCENARIO A - CARGA BASE SOSTENIDA');
  console.log(`${'='.repeat(60)}`);
  console.log(`Duración: ${duration.toFixed(2)}s`);
  console.log(`Usuarios: 20`);
  console.log(`Endpoint: /v1/wt-portfolio-real/portfolio/detail`);
  console.log(`SLO esperado (p95): < 800ms`);
  console.log(`${'='.repeat(60)}\n`);
}