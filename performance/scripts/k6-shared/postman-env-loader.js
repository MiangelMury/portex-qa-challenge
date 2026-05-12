/**
 * Loader de Environment de Postman para k6
 * Lee variables del archivo JSON de Postman y las pone disponibles en k6
 */

import { readFileSync } from 'fs';
import { resolve } from 'path';

/**
 * Carga variables desde archivo de environment de Postman
 * @param {string} filePath - Ruta al archivo JSON de Postman
 * @returns {object} - Object con variables extraídas
 */
export function loadPostmanEnvironment(filePath) {
  try {
    const absolutePath = resolve(filePath);
    const fileContent = readFileSync(absolutePath, 'utf8');
    const envData = JSON.parse(fileContent);

    if (!envData.values || !Array.isArray(envData.values)) {
      throw new Error('Formato de environment inválido: no contiene array "values"');
    }

    // Convierte array de variables a objeto
    const variables = {};
    envData.values.forEach((item) => {
      if (item.enabled !== false && item.value) {
        variables[item.key] = item.value;
      }
    });

    return {
      success: true,
      environment: envData.name,
      variables,
      count: Object.keys(variables).length,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Extrae credenciales específicas del environment
 * @param {object} variables - Variables del environment
 * @returns {object} - Credenciales extraídas
 */
export function extractCredentials(variables) {
  return {
    clientId: variables.clientId || '',
    clientSecret: variables.clientSecret || '',
    officeId: variables.officeId || '',
    baseUrl: variables.baseUrl || 'https://portex-api-qa.infosel.com',
    keycloakUrl: variables.keycloakUrl || 'https://accounts-qa.infosel.com',
    realm: variables.realm || 'wealth-tech',
  };
}

/**
 * Genera command para k6 con variables del environment
 * @param {string} scenarioFile - Ruta del scenario de k6
 * @param {object} variables - Variables extraídas
 * @returns {string} - Comando k6 formado
 */
export function buildK6Command(scenarioFile, variables) {
  const creds = extractCredentials(variables);

  const envVars = [
    `CLIENT_ID=${creds.clientId}`,
    `CLIENT_SECRET=${creds.clientSecret}`,
    creds.officeId ? `OFFICE_ID=${creds.officeId}` : '',
    `API_BASE_URL=${creds.baseUrl}`,
    `KEYCLOAK_URL=${creds.keycloakUrl}`,
    `REALM=${creds.realm}`,
  ]
    .filter(Boolean)
    .join(' ');

  return `${envVars} k6 run "${scenarioFile}"`;
}

export default {
  loadPostmanEnvironment,
  extractCredentials,
  buildK6Command,
};
