/**
 * Generador de reportes para pruebas de rendimiento
 * Procesa métricas de k6 y genera JSON + HTML
 */

import { Writer } from 'k6/io';
import { slos, expectedHttpCodes } from './slos.js';

/**
 * Construye objeto de reporte a partir de estadísticas de k6
 * @param {object} stats - Stats object de k6 post-test
 * @param {string} scenarioName - Nombre del escenario (A, B, C, D)
 * @param {object} customData - Datos adicionales (thresholds alcanzados, punto de quiebre, etc.)
 * @returns {object} - Estructura de reporte JSON
 */
export function buildReportData(stats, scenarioName, customData = {}) {
  const report = {
    scenario: scenarioName,
    timestamp: new Date().toISOString(),
    summary: {
      totalRequests: 0,
      failedRequests: 0,
      errorRate: 0,
      sloViolations: 0,
    },
    endpoints: {},
    customMetrics: customData,
  };

  // Procesa cada endpoint
  Object.keys(slos).forEach((endpointKey) => {
    const slo = slos[endpointKey];
    const endpointReport = {
      name: slo.name,
      sloThresholds: {
        p50: slo.p50,
        p95: slo.p95,
        p99: slo.p99,
      },
      metrics: {
        latency: { p50: 0, p95: 0, p99: 0, min: 0, max: 0, avg: 0 },
        statusCodes: {},
        errorRate: 0,
        sloStatus: { p50Met: false, p95Met: false, p99Met: false },
      },
    };

    // Inicializa status codes
    expectedHttpCodes.forEach((code) => {
      endpointReport.metrics.statusCodes[code] = 0;
    });

    // Busca métricas en stats si existen
    if (stats && stats.metrics) {
      // Latency
      const latencyKey = `${endpointKey}_latency`;
      if (stats.metrics[latencyKey]) {
        const latMetrics = stats.metrics[latencyKey];
        endpointReport.metrics.latency = {
          p50: latMetrics.values?.['p(50)'] || 0,
          p95: latMetrics.values?.['p(95)'] || 0,
          p99: latMetrics.values?.['p(99)'] || 0,
          min: latMetrics.values?.min || 0,
          max: latMetrics.values?.max || 0,
          avg: latMetrics.values?.avg || 0,
        };

        // Valida SLO
        endpointReport.metrics.sloStatus = {
          p50Met: endpointReport.metrics.latency.p50 <= slo.p50,
          p95Met: endpointReport.metrics.latency.p95 <= slo.p95,
          p99Met: endpointReport.metrics.latency.p99 <= slo.p99,
        };
      }

      // Status codes
      expectedHttpCodes.forEach((code) => {
        const codeKey = `${endpointKey}_http_${code}`;
        if (stats.metrics[codeKey]) {
          endpointReport.metrics.statusCodes[code] = stats.metrics[codeKey].value || 0;
        }
      });

      // Error rate
      const errorRateKey = `${endpointKey}_error_rate`;
      if (stats.metrics[errorRateKey]) {
        endpointReport.metrics.errorRate = stats.metrics[errorRateKey].value || 0;
      }
    }

    report.endpoints[endpointKey] = endpointReport;

    // Suma al resumen
    const totalCalls = Object.values(endpointReport.metrics.statusCodes).reduce((a, b) => a + b, 0);
    report.summary.totalRequests += totalCalls;

    if (endpointReport.metrics.errorRate > 0) {
      report.summary.failedRequests += Math.round(totalCalls * endpointReport.metrics.errorRate);
    }

    if (!endpointReport.metrics.sloStatus.p95Met) {
      report.summary.sloViolations++;
    }
  });

  // Calcula error rate total
  if (report.summary.totalRequests > 0) {
    report.summary.errorRate = report.summary.failedRequests / report.summary.totalRequests;
  }

  return report;
}

/**
 * Exporta reporte a archivo JSON
 * @param {object} reportData - Datos del reporte
 * @param {string} filePath - Ruta completa del archivo JSON
 */
export function exportToJSON(reportData, filePath) {
  try {
    const writer = new Writer(`file://${filePath}`);
    writer.writeJSON(reportData);
    writer.close();
    console.log(`✓ Reporte JSON exportado: ${filePath}`);
  } catch (error) {
    console.error(`✗ Error exportando JSON: ${error.message}`);
  }
}

/**
 * Genera HTML visual del reporte
 * @param {object} reportData - Datos del reporte
 * @param {string} filePath - Ruta completa del archivo HTML
 */
export function exportToHTML(reportData, filePath) {
  const html = generateHTMLReport(reportData);

  try {
    const writer = new Writer(`file://${filePath}`);
    writer.write(html);
    writer.close();
    console.log(`✓ Reporte HTML exportado: ${filePath}`);
  } catch (error) {
    console.error(`✗ Error exportando HTML: ${error.message}`);
  }
}

/**
 * Genera contenido HTML del reporte
 * @param {object} reportData - Datos del reporte
 * @returns {string} - HTML completo
 */
function generateHTMLReport(reportData) {
  const endpointRows = Object.entries(reportData.endpoints)
    .map(([key, ep]) => {
      const sloStatus = ep.metrics.sloStatus;
      const p95Status = sloStatus.p95Met ? '✓ PASS' : '✗ FAIL';
      const p95Class = sloStatus.p95Met ? 'pass' : 'fail';

      return `
        <tr class="${p95Class}">
          <td>${ep.name}</td>
          <td>${ep.metrics.latency.p50.toFixed(2)}ms</td>
          <td>${ep.sloThresholds.p50}ms</td>
          <td>${ep.metrics.latency.p95.toFixed(2)}ms</td>
          <td>${ep.sloThresholds.p95}ms</td>
          <td>${ep.metrics.latency.p99.toFixed(2)}ms</td>
          <td>${ep.sloThresholds.p99}ms</td>
          <td class="${p95Class}">${p95Status}</td>
          <td>${(ep.metrics.errorRate * 100).toFixed(2)}%</td>
        </tr>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Portex Performance Report - Scenario ${reportData.scenario}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      margin: 0;
      padding: 20px;
      background: #f5f5f5;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: white;
      border-radius: 8px;
      padding: 24px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    h1 {
      color: #333;
      margin: 0 0 8px 0;
    }
    .timestamp {
      color: #666;
      font-size: 14px;
      margin-bottom: 24px;
    }
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 16px;
      margin-bottom: 32px;
    }
    .summary-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 20px;
      border-radius: 8px;
    }
    .summary-card.error {
      background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
    }
    .summary-card.violation {
      background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
    }
    .summary-card-label {
      font-size: 12px;
      opacity: 0.9;
      text-transform: uppercase;
      font-weight: 600;
    }
    .summary-card-value {
      font-size: 32px;
      font-weight: bold;
      margin-top: 8px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 16px;
      font-size: 14px;
    }
    thead {
      background: #f8f9fa;
      border-bottom: 2px solid #dee2e6;
    }
    th {
      padding: 12px;
      text-align: left;
      font-weight: 600;
      color: #333;
    }
    td {
      padding: 12px;
      border-bottom: 1px solid #dee2e6;
    }
    tr.pass {
      background: #f0f9ff;
    }
    tr.fail {
      background: #fff5f5;
    }
    .pass {
      color: #22863a;
      font-weight: 600;
    }
    .fail {
      color: #cb2431;
      font-weight: 600;
    }
    .footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid #dee2e6;
      color: #666;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>Portex Performance Report</h1>
    <p class="timestamp">Escenario: ${reportData.scenario} | Generado: ${reportData.timestamp}</p>

    <div class="summary">
      <div class="summary-card">
        <div class="summary-card-label">Total de Requests</div>
        <div class="summary-card-value">${reportData.summary.totalRequests.toLocaleString()}</div>
      </div>
      <div class="summary-card error">
        <div class="summary-card-label">Requests Fallidos</div>
        <div class="summary-card-value">${reportData.summary.failedRequests}</div>
      </div>
      <div class="summary-card error">
        <div class="summary-card-label">Error Rate</div>
        <div class="summary-card-value">${(reportData.summary.errorRate * 100).toFixed(2)}%</div>
      </div>
      <div class="summary-card violation">
        <div class="summary-card-label">SLO Violaciones</div>
        <div class="summary-card-value">${reportData.summary.sloViolations}</div>
      </div>
    </div>

    <h2>SLO Validation Results (2.1)</h2>
    <table>
      <thead>
        <tr>
          <th>Endpoint</th>
          <th>p50 (Actual)</th>
          <th>p50 (SLO)</th>
          <th>p95 (Actual)</th>
          <th>p95 (SLO)</th>
          <th>p99 (Actual)</th>
          <th>p99 (SLO)</th>
          <th>Status</th>
          <th>Error Rate</th>
        </tr>
      </thead>
      <tbody>
        ${endpointRows}
      </tbody>
    </table>

    <div class="footer">
      <p>Portex QA - Performance Testing Suite | Powered by k6</p>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Consolida múltiples reportes en uno unificado
 * @param {array} reports - Array de reportData de cada escenario
 * @returns {object} - Reporte consolidado
 */
export function consolidateReports(reports) {
  const consolidated = {
    timestamp: new Date().toISOString(),
    scenarios: reports,
    summary: {
      totalScenarios: reports.length,
      totalSloViolations: 0,
      failedScenarios: 0,
      endpointResults: {},
    },
  };

  // Consolida violaciones
  reports.forEach((report) => {
    consolidated.summary.totalSloViolations += report.summary.sloViolations;
    if (report.summary.errorRate > 0.05) {
      consolidated.summary.failedScenarios++;
    }

    // Agrupa resultados por endpoint
    Object.entries(report.endpoints).forEach(([key, ep]) => {
      if (!consolidated.summary.endpointResults[key]) {
        consolidated.summary.endpointResults[key] = [];
      }
      consolidated.summary.endpointResults[key].push({
        scenario: report.scenario,
        sloMet: ep.metrics.sloStatus.p95Met,
        actualP95: ep.metrics.latency.p95,
        expectedP95: ep.sloThresholds.p95,
      });
    });
  });

  return consolidated;
}

export default {
  buildReportData,
  exportToJSON,
  exportToHTML,
  consolidateReports,
};
