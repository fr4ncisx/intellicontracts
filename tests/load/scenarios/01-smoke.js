// tests/load/scenarios/01-smoke.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { CONFIG } from '../config/environments.js';
import { ENTERPRISE_THRESHOLDS } from '../config/thresholds.js';
import { getOrCreateVuSession } from '../helpers/auth.helper.js';
import { generateHtmlReport } from '../helpers/html-report.js';

export const options = {
  vus: 5,
  duration: '20s',
  thresholds: ENTERPRISE_THRESHOLDS,
};

export default function () {
  // 1. Frontend SSR Smoke
  const webRes = http.get(CONFIG.WEB_URL);
  check(webRes, {
    'web frontend status is 200': (r) => r.status === 200,
    'web contains IntelliContracts title': (r) => r.body && r.body.includes('IntelliContracts'),
  });

  // 2. Backend Health Liveness & Readiness
  const livenessRes = http.get(`${CONFIG.API_URL}/health/liveness`);
  check(livenessRes, {
    'liveness status is 200': (r) => r.status === 200,
  });

  const readinessRes = http.get(`${CONFIG.API_URL}/health/readiness`);
  check(readinessRes, {
    'readiness status is 200': (r) => r.status === 200,
  });

  // 3. User Register & Login
  const auth = getOrCreateVuSession();
  check(auth, {
    'user registered and authenticated': (a) => a !== null && a.token !== undefined,
  });

  sleep(1);
}

export function handleSummary(data) {
  return {
    'reports/smoke-summary.html': generateHtmlReport(data, 'IntelliContracts - Smoke Load Test'),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}

// Fallback text summary formatter
function textSummary(data) {
  const reqs = data.metrics.http_reqs ? data.metrics.http_reqs.values.count : 0;
  const p95 = data.metrics.http_req_duration ? data.metrics.http_req_duration.values['p(95)'].toFixed(2) : 0;
  const err = data.metrics.http_req_failed ? (data.metrics.http_req_failed.values.rate * 100).toFixed(2) : 0;
  return `\n>>> [SMOKE TEST FINISHED] Total Reqs: ${reqs} | p95: ${p95}ms | Errs: ${err}%\n`;
}
