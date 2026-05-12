/**
 * Script Executor - Ejecuta todos los escenarios (A, B, C, D) secuencialmente
 * Consolida resultados en un único reporte
 *
 * Uso:
 * node run-all-scenarios.js --client-id <ID> --client-secret <SECRET> [--office-id <ID>]
 * node run-all-scenarios.js --env-file <path-to-postman-environment.json>
 *
 * O con variables de ambiente:
 * CLIENT_ID=xxx CLIENT_SECRET=xxx node run-all-scenarios.js
 */

import { exec } from 'child_process';
import { promises as fs } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { loadPostmanEnvironment, extractCredentials } from './k6-shared/postman-env-loader.js';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');

// Parsea argumentos de línea de comandos
const args = process.argv.slice(2);
let clientId = process.env.CLIENT_ID;
let clientSecret = process.env.CLIENT_SECRET;
let officeId = process.env.OFFICE_ID || '';
let apiBaseUrl = process.env.API_BASE_URL;
let keycloakUrl = process.env.KEYCLOAK_URL;
let realm = process.env.REALM;
let envFilePath = process.env.POSTMAN_ENV_FILE || '';
let scenarioArg = null;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--client-id') clientId = args[++i];
  if (args[i] === '--client-secret') clientSecret = args[++i];
  if (args[i] === '--office-id') officeId = args[++i];
  if (args[i] === '--api-base-url') apiBaseUrl = args[++i];
  if (args[i] === '--keycloak-url') keycloakUrl = args[++i];
  if (args[i] === '--realm') realm = args[++i];
  if (args[i] === '--env-file' || args[i] === '--postman-env-file') envFilePath = args[++i];
  if (args[i] === '--scenario') scenarioArg = args[++i];
}

let postmanVars = {};
if (envFilePath) {
  const envResult = loadPostmanEnvironment(envFilePath);
  if (!envResult.success) {
    console.error(`❌ Error cargando archivo Postman environment: ${envResult.error}`);
    process.exit(1);
  }
  postmanVars = envResult.variables;
  console.log(`✓ Cargadas ${envResult.count} variables desde el environment '${envResult.environment}'`);
}

const resolvedCredentials = {
  clientId: clientId || postmanVars.clientId || '',
  clientSecret: clientSecret || postmanVars.clientSecret || '',
  officeId: officeId || postmanVars.officeId || '',
  apiBaseUrl: apiBaseUrl || postmanVars.baseUrl || 'https://portex-api-qa.infosel.com',
  keycloakUrl: keycloakUrl || postmanVars.keycloakUrl || 'https://accounts-qa.infosel.com',
  realm: realm || postmanVars.realm || 'wealth-tech',
};

if (!resolvedCredentials.clientId || !resolvedCredentials.clientSecret) {
  console.error('❌ Error: CLIENT_ID y CLIENT_SECRET son requeridos');
  console.error('\nUso:');
  console.error('  node run-all-scenarios.js --client-id <ID> --client-secret <SECRET>');
  console.error('  node run-all-scenarios.js --env-file <path-to-postman-environment.json>');
  console.error('  CLIENT_ID=xxx CLIENT_SECRET=xxx node run-all-scenarios.js');
  process.exit(1);
}

// Configuración de directorios
const scenariosDir = join(__dirname, 'k6-scenarios');
const resultsDir = join(__dirname, '..', 'results');
const scenarios = [
  { name: 'A', file: 'scenario-a-baseline.js', description: 'Carga Base Sostenida' },
  { name: 'B', file: 'scenario-b-spike.js', description: 'Pico de Concurrencia' },
  { name: 'C', file: 'scenario-c-stress.js', description: 'Estrés hasta Quiebre' },
  { name: 'D', file: 'scenario-d-mixed.js', description: 'Flujo Mixto Concurrente' },
];

// Permite ejecutar un escenario específico por nombre (A, B, C, D) o archivo
// Uso: node run-all-scenarios.js --scenario A
//      node run-all-scenarios.js --scenario scenario-b-spike.js
// (Ya procesado en el primer bucle)

if (scenarioArg) {
  let scenarioObj = scenarios.find(s => s.name === scenarioArg || s.file === scenarioArg);
  if (!scenarioObj && scenarioArg.endsWith('.js')) {
    // Permite ejecutar cualquier archivo js en k6-scenarios
    scenarioObj = { name: scenarioArg.replace(/\.js$/, ''), file: scenarioArg, description: scenarioArg };
  }
  if (!scenarioObj) {
    console.error(`❌ Escenario '${scenarioArg}' no encontrado.`);
    process.exit(1);
  }
  (async () => {
    try {
      await fs.mkdir(resultsDir, { recursive: true });
    } catch {}
    try {
      const result = await runScenario(scenarioObj, 1);
      await generateConsolidatedReport([result]);
      process.exit(0);
    } catch (error) {
      console.error(`❌ ${error.message}`);
      process.exit(1);
    }
  })();
  // No return; just let the async IIFE handle exit
}

function buildK6Env() {
  const env = {
    ...process.env,
    CLIENT_ID: resolvedCredentials.clientId,
    CLIENT_SECRET: resolvedCredentials.clientSecret,
    API_BASE_URL: resolvedCredentials.apiBaseUrl,
    KEYCLOAK_URL: resolvedCredentials.keycloakUrl,
    REALM: resolvedCredentials.realm,
  };

  if (resolvedCredentials.officeId) {
    env.OFFICE_ID = resolvedCredentials.officeId;
  }

  if (envFilePath) {
    env.POSTMAN_ENV_FILE = envFilePath;
  }

  return env;
}

async function runScenario(scenario, index) {
  return new Promise((resolve, reject) => {
    const scenarioPath = join(scenariosDir, scenario.file);
    const outputFile = join(resultsDir, `scenario-${scenario.name.toLowerCase()}-results.json`);

    const cmd = `k6 run "${scenarioPath}" --out json="${outputFile}"`;

    console.log(`\n${'='.repeat(70)}`);
    console.log(`[${index}/${scenarios.length}] Ejecutando ESCENARIO ${scenario.name}: ${scenario.description}`);
    console.log(`${'='.repeat(70)}`);

    const proc = exec(cmd, {
      env: buildK6Env(),
      maxBuffer: 10 * 1024 * 1024,
    });

    proc.stdout?.on('data', (data) => {
      process.stdout.write(data);
    });

    proc.stderr?.on('data', (data) => {
      process.stderr.write(data);
    });

    proc.on('close', (code) => {
      if (code === 0) {
        console.log(`✓ Escenario ${scenario.name} completado exitosamente`);
        resolve({ scenario, code, outputFile });
      } else {
        console.error(`✗ Escenario ${scenario.name} falló con código ${code}`);
        reject(new Error(`Escenario ${scenario.name} falló`));
      }
    });
  });
}

async function generateConsolidatedReport(results) {
  const timestamp = new Date().toISOString();
  const reportData = {
    timestamp,
    executionSummary: {
      totalScenarios: results.length,
      scenarioDetails: {},
    },
    sloComplianceSummary: {},
  };

  for (const result of results) {
    try {
      const jsonData = await fs.readFile(result.outputFile, 'utf8');
      const parsedData = JSON.parse(jsonData);

      reportData.executionSummary.scenarioDetails[`scenario_${result.scenario.name}`] = {
        name: result.scenario.description,
        file: result.scenario.file,
        status: result.code === 0 ? 'PASS' : 'FAIL',
      };
    } catch (error) {
      console.warn(`⚠ No se pudo leer resultado de Escenario ${result.scenario.name}: ${error.message}`);
    }
  }

  const consolidatedPath = join(resultsDir, 'portex-performance-results.json');
  await fs.writeFile(consolidatedPath, JSON.stringify(reportData, null, 2));
  console.log(`\n✓ Reporte consolidado exportado: ${consolidatedPath}`);
}

async function main() {
  console.log(`\n${'█'.repeat(70)}`);
  console.log(`PORTEX QA - SUITE DE PRUEBAS DE RENDIMIENTO (K6)`);
  console.log(`${'█'.repeat(70)}`);
  console.log(`Timestamp: ${new Date().toISOString()}`);
  console.log(`Escenarios a ejecutar: ${scenarios.length}`);
  console.log(`Directorio de resultados: ${resultsDir}`);

  try {
    await fs.mkdir(resultsDir, { recursive: true });
  } catch (error) {
    // puede fallar si ya existe
  }

  const results = [];
  let failedScenarios = 0;

  for (let i = 0; i < scenarios.length; i++) {
    try {
      const result = await runScenario(scenarios[i], i + 1);
      results.push(result);
    } catch (error) {
      console.error(`❌ ${error.message}`);
      failedScenarios++;
    }
  }

  if (results.length > 0) {
    await generateConsolidatedReport(results);
  }

  console.log(`\n${'█'.repeat(70)}`);
  console.log(`RESUMEN DE EJECUCIÓN`);
  console.log(`${'█'.repeat(70)}`);
  console.log(`Escenarios ejecutados: ${results.length}/${scenarios.length}`);
  console.log(`Escenarios exitosos: ${results.length - failedScenarios}`);
  console.log(`Escenarios fallidos: ${failedScenarios}`);
  console.log(`\nResultados guardados en: ${resultsDir}`);
  console.log(`${'█'.repeat(70)}\n`);

  process.exit(failedScenarios > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error('❌ Error fatal:', error);
  process.exit(1);
});
