// tests/load/scenarios/04-spike.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { CONFIG } from '../config/environments.js';
import { SPIKE_THRESHOLDS } from '../config/thresholds.js';
import { generateHtmlReport } from '../helpers/html-report.js';

export const options = {
  stages: [
    { duration: '5s', target: 10 },    // Carga base normal
    { duration: '10s', target: 300 },  // PICO ABRUPTO: Salto a 300 VUs en 10 segundos
    { duration: '20s', target: 300 },  // Sostener el pico masivo
    { duration: '10s', target: 10 },   // Recuperación
    { duration: '5s', target: 0 },     // Cierre
  ],
  thresholds: SPIKE_THRESHOLDS,
};

export default function () {
  // Petición mixta a Frontend SSR y Backend Health en ráfaga
  const rand = Math.random();

  if (rand < 0.5) {
    // 50% tráfico a Frontend Next.js SSR
    const res = http.get(CONFIG.WEB_URL, {
      headers: { 'X-Forwarded-For': `10.200.${Math.floor(__VU / 254)}.${__VU % 254}` },
    });
    check(res, {
      'frontend SSR status is 200': (r) => r.status === 200,
    });
  } else {
    // 50% tráfico a Backend Core API Health
    const res = http.get(`${CONFIG.API_URL}/health/liveness`, {
      headers: { 'X-Forwarded-For': `10.200.${Math.floor(__VU / 254)}.${__VU % 254}` },
    });
    check(res, {
      'api liveness status is 200': (r) => r.status === 200,
    });
  }

  sleep(0.5);
}

export function handleSummary(data) {
  return {
    'reports/spike-summary.html': generateHtmlReport(data, 'IntelliContracts - 300 VUs Spike Test (Traffic Surge)'),
    stdout: textSummary(data),
  };
}

function textSummary(data) {
  const reqs = data.metrics.http_reqs ? data.metrics.http_reqs.values.count : 0;
  const p95 = data.metrics.http_req_duration ? data.metrics.http_req_duration.values['p(95)'].toFixed(2) : 0;
  const err = data.metrics.http_req_failed ? (data.metrics.http_req_failed.values.rate * 100).toFixed(2) : 0;
  return `\n>>> [SPIKE TEST FINISHED] Total Surge Reqs: ${reqs} | p95: ${p95}ms | Error Rate: ${err}%\n`;
}
