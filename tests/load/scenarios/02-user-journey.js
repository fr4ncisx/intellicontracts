// tests/load/scenarios/02-user-journey.js
import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { CONFIG } from '../config/environments.js';
import { USER_JOURNEY_THRESHOLDS } from '../config/thresholds.js';
import { getOrCreateVuSession } from '../helpers/auth.helper.js';
import { generateHtmlReport } from '../helpers/html-report.js';

export const options = {
  stages: [
    { duration: '10s', target: 15 },  // Calentamiento a 15 VUs
    { duration: '20s', target: 35 },  // Rampa hasta 35 VUs simultáneos
    { duration: '20s', target: 35 },  // Carga sostenida a 35 VUs
    { duration: '10s', target: 0 },   // Rampa descendente
  ],
  thresholds: USER_JOURNEY_THRESHOLDS,
};

export default function () {
  let auth = null;
  let contractId = null;

  // 1. Registro y Autenticación
  group('01_Authentication', () => {
    auth = getOrCreateVuSession();
    check(auth, {
      'login successful and token retrieved': (a) => a && a.token,
    });
  });

  if (!auth) {
    sleep(1);
    return;
  }

  // 2. Consulta de Contratos
  group('02_ListContracts', () => {
    const listRes = http.get(`${CONFIG.API_URL}/api/v1/contracts`, { headers: auth.headers });
    check(listRes, {
      'list contracts status is 200': (r) => r.status === 200,
    });
  });

  // 3. Creación de Contrato IT con Hitos
  group('03_CreateContract', () => {
    const payload = JSON.stringify({
      title: `Contrato Software Dev VU-${__VU}-${Date.now()}`,
      category: 'SOFTWARE_DEVELOPMENT',
      freelancerEmail: auth.creds.email,
      freelancerName: auth.creds.fullName,
      clientEmail: `client_${__VU}_${__ITER}@enterprise.com`,
      clientName: `Enterprise Client ${__VU}`,
      clientTaxId: `B-${10000000 + __VU}`,
      currency: 'USD',
      terms: {
        ipOwnershipHoldback: true,
        scopeCreepProtection: true,
        feedbackTimeoutHours: 48,
      },
      milestones: [
        {
          title: 'Arquitectura y Modelado de Datos',
          description: 'Definicion de entidades, agregados DDD y migraciones',
          deliverableCriteria: 'Esquema validado y endpoints listos',
          amountCents: 250000,
          currency: 'USD',
        },
        {
          title: 'Desarrollo Core API y Frontend',
          description: 'Implementacion de modulos y componentes UI',
          deliverableCriteria: 'Tests aprobados y build exitoso',
          amountCents: 500000,
          currency: 'USD',
        },
      ],
    });

    const createRes = http.post(`${CONFIG.API_URL}/api/v1/contracts`, payload, { headers: auth.headers });
    const createOk = check(createRes, {
      'contract created with 201': (r) => r.status === 201,
    });

    if (createOk) {
      const body = createRes.json();
      contractId = body.id && body.id.value ? body.id.value : (body.id || body._id);
    }
  });

  // 4. Consulta de Detalle y Auditoría de Eventos
  if (contractId) {
    group('04_GetContractDetails', () => {
      const detailRes = http.get(`${CONFIG.API_URL}/api/v1/contracts/${contractId}`, { headers: auth.headers });
      check(detailRes, {
        'contract details status is 200': (r) => r.status === 200,
        'contract details has title': (r) => {
          const b = r.json();
          return b && b.title;
        },
      });
    });

    group('05_EscrowSummary', () => {
      const escrowRes = http.get(`${CONFIG.API_URL}/api/v1/contracts/${contractId}/escrow`, { headers: auth.headers });
      check(escrowRes, {
        'escrow summary status is 200': (r) => r.status === 200,
      });
    });

    group('06_PublicVerification', () => {
      const verifyRes = http.get(`${CONFIG.API_URL}/api/v1/public/contracts/${contractId}`, {
        headers: { 'X-Forwarded-For': auth.creds.ip },
      });
      check(verifyRes, {
        'public verification status is 200': (r) => r.status === 200,
        'verification returns contract data': (r) => {
          const b = r.json();
          return b && (b.status || b.id || b.title);
        },
      });
    });
  }

  sleep(Math.random() * 2 + 2); // Pausa realista entre 2s y 4s
}

export function handleSummary(data) {
  return {
    'reports/user-journey-summary.html': generateHtmlReport(data, 'IntelliContracts - User Journey Load Test (35 VUs)'),
    stdout: textSummary(data),
  };
}

function textSummary(data) {
  const reqs = data.metrics.http_reqs ? data.metrics.http_reqs.values.count : 0;
  const p95 = data.metrics.http_req_duration ? data.metrics.http_req_duration.values['p(95)'].toFixed(2) : 0;
  const err = data.metrics.http_req_failed ? (data.metrics.http_req_failed.values.rate * 100).toFixed(2) : 0;
  return `\n>>> [USER JOURNEY COMPLETED] Total Reqs: ${reqs} | p95: ${p95}ms | Error Rate: ${err}%\n`;
}
