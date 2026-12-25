// tests/load/scenarios/03-pdf-stress.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { CONFIG } from '../config/environments.js';
import { PDF_THRESHOLDS } from '../config/thresholds.js';
import { registerAndLoginVu } from '../helpers/auth.helper.js';
import { generateHtmlReport } from '../helpers/html-report.js';

export const options = {
  stages: [
    { duration: '10s', target: 5 },   // Calentamiento con 5 VUs concurrentes
    { duration: '25s', target: 20 },  // 20 peticiones simultáneas de generación PDF
    { duration: '20s', target: 20 },  // Carga sostenida en Chromium
    { duration: '10s', target: 0 },   // Enfriamiento
  ],
  thresholds: PDF_THRESHOLDS,
};

// Setup: Registrar usuario y crear contrato para las pruebas de generación de PDF
export function setup() {
  const auth = registerAndLoginVu();
  if (!auth) {
    throw new Error('No se pudo autenticar usuario maestro para prueba de PDF');
  }

  const payload = JSON.stringify({
    title: `Contrato de Estrés PDF - ${Date.now()}`,
    category: 'SOFTWARE_DEVELOPMENT',
    freelancerEmail: auth.creds.email,
    freelancerName: auth.creds.fullName,
    clientEmail: 'client@pdfstress.com',
    clientName: 'Stress Testing Corp',
    clientTaxId: 'B-99887766',
    currency: 'USD',
    terms: {
      ipOwnershipHoldback: true,
      scopeCreepProtection: true,
      feedbackTimeoutHours: 48,
    },
    milestones: [
      {
        title: 'Hito 1: Setup Inicial',
        description: 'Descripcion del hito',
        deliverableCriteria: 'Criterio de entrega',
        amountCents: 150000,
        currency: 'USD',
      },
    ],
  });

  const createRes = http.post(`${CONFIG.API_URL}/api/v1/contracts`, payload, { headers: auth.headers });
  const contract = createRes.json();

  const contractId = contract.id && contract.id.value ? contract.id.value : (contract.id || contract._id);
  const pin = contract.verificationPin && contract.verificationPin.rawPin ? contract.verificationPin.rawPin : '123456';
  const tokenParam = `pin=${pin}`;

  return {
    contractId,
    tokenParam,
    authToken: auth.token,
    authHeaders: auth.headers,
  };
}

export default function (data) {
  const headers = {
    Authorization: `Bearer ${data.authToken}`,
    'X-Forwarded-For': `10.${Math.floor(__VU / 250) + 1}.${__VU % 250}.${(__ITER % 250) + 1}`,
  };

  const url = data.tokenParam
    ? `${CONFIG.API_URL}/api/v1/contracts/${data.contractId}/pdf?${data.tokenParam}`
    : `${CONFIG.API_URL}/api/v1/contracts/${data.contractId}/pdf`;

  // Solicitar generación / descarga del PDF oficial renderizado por Chromium
  const pdfRes = http.get(url, {
    headers,
    timeout: '20s',
  });

  check(pdfRes, {
    'PDF status is 200': (r) => r.status === 200,
    'PDF response has downloadUrl or application/pdf': (r) => {
      if (r.status !== 200) return false;
      const ct = r.headers['Content-Type'] || r.headers['content-type'];
      if (ct && ct.includes('pdf')) return true;
      try {
        const b = r.json();
        return b && b.downloadUrl;
      } catch {
        return r.body && r.body.length > 50;
      }
    },
  });

  sleep(1);
}

export function handleSummary(data) {
  return {
    'reports/pdf-stress-summary.html': generateHtmlReport(data, 'IntelliContracts - PDF Engine Chromium Stress Test'),
    stdout: textSummary(data),
  };
}

function textSummary(data) {
  const reqs = data.metrics.http_reqs ? data.metrics.http_reqs.values.count : 0;
  const p95 = data.metrics.http_req_duration ? data.metrics.http_req_duration.values['p(95)'].toFixed(2) : 0;
  const max = data.metrics.http_req_duration ? data.metrics.http_req_duration.values.max.toFixed(2) : 0;
  const err = data.metrics.http_req_failed ? (data.metrics.http_req_failed.values.rate * 100).toFixed(2) : 0;
  return `\n>>> [PDF CHROMIUM STRESS FINISHED] PDFs Generated: ${reqs} | p95: ${p95}ms | Max: ${max}ms | Errors: ${err}%\n`;
}
