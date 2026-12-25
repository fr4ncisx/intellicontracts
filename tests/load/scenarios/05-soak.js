// tests/load/scenarios/05-soak.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { CONFIG } from '../config/environments.js';
import { ENTERPRISE_THRESHOLDS } from '../config/thresholds.js';
import { generateHtmlReport } from '../helpers/html-report.js';

export const options = {
  stages: [
    { duration: '15s', target: 30 },  // Rampa a 30 VUs
    { duration: '3m', target: 30 },   // Carga constante prolongada para detectar memory leaks
    { duration: '15s', target: 0 },   // Cierre gradual
  ],
  thresholds: ENTERPRISE_THRESHOLDS,
};

export default function () {
  const ip = `10.50.${Math.floor(__VU / 254)}.${Math.max(1, __VU % 254)}`;
  const headers = { 'X-Forwarded-For': ip };

  // 1. Monitoreo constante de salud con reporte de memoria
  const res = http.get(`${CONFIG.API_URL}/health/readiness`, { headers });
  check(res, {
    'system readiness status is 200': (r) => r.status === 200,
    'database connection pool active': (r) => {
      const b = r.json();
      return b && b.info && b.info.database && b.info.database.status === 'up';
    },
    's3 storage connection active': (r) => {
      const b = r.json();
      return b && b.info && b.info.storage && b.info.storage.status === 'up';
    },
  });

  // 2. Visita regular al frontend
  const webRes = http.get(CONFIG.WEB_URL, { headers });
  check(webRes, {
    'frontend stable with 200': (r) => r.status === 200,
  });

  sleep(1.5);
}

export function handleSummary(data) {
  return {
    'reports/soak-summary.html': generateHtmlReport(data, 'IntelliContracts - Soak Endurance Test (Memory Leak Detection)'),
    stdout: textSummary(data),
  };
}

function textSummary(data) {
  const reqs = data.metrics.http_reqs ? data.metrics.http_reqs.values.count : 0;
  const p95 = data.metrics.http_req_duration ? data.metrics.http_req_duration.values['p(95)'].toFixed(2) : 0;
  const err = data.metrics.http_req_failed ? (data.metrics.http_req_failed.values.rate * 100).toFixed(2) : 0;
  return `\n>>> [SOAK ENDURANCE TEST FINISHED] Total Reqs: ${reqs} | p95: ${p95}ms | Error Rate: ${err}%\n`;
}
