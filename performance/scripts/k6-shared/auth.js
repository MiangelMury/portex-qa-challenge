/**
 * Módulo de autenticación OAuth2 con Keycloak
 * Obtiene tokens, los cachea y maneja refresh si es necesario
 */

import http from 'k6/http';
import { check } from 'k6';
import { config } from './config.js';

let cachedToken = null;
let tokenExpiry = 0;

/**
 * Obtiene token Bearer de Keycloak
 * Cachea el token durante la duración de la prueba
 * @returns {string} - Token Bearer para usar en headers
 */
export function getAuthToken() {
  const now = Date.now();

  // Si el token es válido y no ha expirado, usa el cacheado
  if (cachedToken && now < tokenExpiry) {
    return cachedToken;
  }

  // Obtiene nuevo token de Keycloak
  const tokenUrl = `${config.keycloakUrl}${config.tokenEndpoint}`;
  const payload = {
    grant_type: 'client_credentials',
    client_id: config.clientId,
    client_secret: config.clientSecret,
  };

  const params = {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    timeout: `${config.connectionTimeout}ms`,
  };

  const response = http.post(tokenUrl, payload, params);

  // Valida respuesta
  const success = check(response, {
    'Token request status 200': (r) => r.status === 200,
  });

  if (!success || response.status !== 200) {
    throw new Error(`Failed to get token. Status: ${response.status}, Body: ${response.body}`);
  }

  const tokenData = response.json();

  // Cachea token y expiry
  // Usa 90% del expires_in para refrescar antes de que expire
  cachedToken = tokenData.access_token;
  const expiresIn = tokenData.expires_in || 3600; // 1 hora por defecto
  tokenExpiry = now + (expiresIn * 0.9 * 1000); // 90% en ms

  return cachedToken;
}

/**
 * Invalida el token en caché forzando nuevo login en siguiente llamada
 */
export function invalidateToken() {
  cachedToken = null;
  tokenExpiry = 0;
}

/**
 * Obtiene headers con autenticación Bearer
 * @returns {object} - Headers HTTP con Authorization
 */
export function getAuthHeaders() {
  const token = getAuthToken();
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
}

export default {
  getAuthToken,
  getAuthHeaders,
  invalidateToken,
};
