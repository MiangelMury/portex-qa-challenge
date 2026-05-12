/**
 * Configuración centralizada para pruebas de rendimiento k6
 * URLs, endpoints, variables de ambiente y timeouts
 */

import { open } from 'k6';

function parsePostmanEnvironment(filePath) {
  try {
    const raw = open(filePath);
    const env = JSON.parse(raw);
    if (!env.values || !Array.isArray(env.values)) {
      throw new Error('El archivo Postman environment no contiene un array values válido');
    }

    const variables = {};
    env.values.forEach((item) => {
      if (item.enabled !== false) {
        variables[item.key] = item.value ?? '';
      }
    });

    return variables;
  } catch (error) {
    console.error(`Error cargando Postman environment desde ${filePath}: ${error.message}`);
    return {};
  }
}

function getEnvVar(key, defaultValue) {
  const envValue = __ENV[key];
  if (envValue !== undefined && envValue !== null && envValue !== '') {
    return envValue;
  }

  if (postmanEnvVariables[key] !== undefined && postmanEnvVariables[key] !== null) {
    return postmanEnvVariables[key];
  }

  return defaultValue;
}

const postmanEnvVariables = __ENV.POSTMAN_ENV_FILE
  ? parsePostmanEnvironment(__ENV.POSTMAN_ENV_FILE)
  : {};

export const config = {
  // URLs base
  apiBaseUrl: getEnvVar('API_BASE_URL', getEnvVar('baseUrl', 'https://portex-api-qa.infosel.com')),
  keycloakUrl: getEnvVar('KEYCLOAK_URL', getEnvVar('keycloakUrl', 'https://accounts-qa.infosel.com')),
  realm: getEnvVar('REALM', getEnvVar('realm', 'wealth-tech')),

  // Credenciales (desde variables de ambiente o Postman env)
  clientId: getEnvVar('CLIENT_ID', getEnvVar('clientId', '')),
  clientSecret: getEnvVar('CLIENT_SECRET', getEnvVar('clientSecret', '')),
  officeId: getEnvVar('OFFICE_ID', getEnvVar('officeId', '')),

  // Timeouts (ms)
  connectionTimeout: parseInt(getEnvVar('TIMEOUT', '30000'), 10),
  requestTimeout: parseInt(getEnvVar('REQUEST_TIMEOUT', '30000'), 10),

  // Endpoints
  endpoints: {
    // Portfolio
    portfolioDetail: '/v1/wt-portfolio-real/portfolio/detail',
    position: '/v1/wt-portfolio-real/position',
    portfolioDashboardCard: '/v1/wt-portfolio-real/portfolio/dashboard/card',
    
    // Returns
    returns: '/v1/wt-returns/returns',
    investmentTwr: '/v1/wt-returns/investment/twr',
    
    // Catalogs
    catalogs: '/api/v1/catalog/catalogs',
  },

  // Headers comunes
  commonHeaders: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },

  // OAuth2 Token endpoint
  tokenEndpoint: '/realms/wealth-tech/protocol/openid-connect/token',

  // Test configuration
  test: {
    // Escenario A - Carga Base
    scenarioA: {
      vus: 20,
      duration: '2m',
    },
    // Escenario B - Pico
    scenarioB: {
      stages: [
        { duration: '30s', target: 80 },  // Rampa 1->80 en 30s
        { duration: '1m', target: 80 },   // Sostenido 1 minuto
        { duration: '10s', target: 0 },   // Rampa down
      ],
    },
    // Escenario C - Estrés
    scenarioC: {
      initialVus: 10,
      incrementVus: 10,
      incrementInterval: '30s',
      maxVus: 1000, // Max para prevenir overflow
      errorRateThreshold: 0.05, // 5%
      latencyDegradationFactor: 3, // 3x baseline
    },
    // Escenario D - Flujo Mixto
    scenarioD: {
      vus: 50,
      duration: '5m',
      iterationDuration: '10s', // Tiempo estimado por iteración (flujo)
    },
  },
};

/**
 * Obtiene URL completa de endpoint
 * @param {string} endpoint - Clave del endpoint (ej: 'portfolioDetail')
 * @returns {string} - URL completa
 */
export function getEndpointUrl(endpoint) {
  const path = config.endpoints[endpoint];
  if (!path) {
    throw new Error(`Endpoint no encontrado: ${endpoint}`);
  }
  return `${config.apiBaseUrl}${path}`;
}

/**
 * Obtiene headers con token de autenticación
 * @param {string} token - Token JWT/Bearer
 * @returns {object} - Headers completos
 */
export function getAuthHeaders(token) {
  return {
    ...config.commonHeaders,
    'Authorization': `Bearer ${token}`,
  };
}

export default config;
