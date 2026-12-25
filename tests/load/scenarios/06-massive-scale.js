// tests/load/scenarios/06-massive-scale.js
import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { CONFIG } from '../config/environments.js';
import { MASSIVE_SCALE_THRESHOLDS } from '../config/thresholds.js';
import { registerAndLoginVu, getOrCreateVuSession } from '../helpers/auth.helper.js';
import { generateHtmlReport } from '../helpers/html-report.js';

export const options = {
  stages: [
    { duration: '15s', target: 500 },  // Calentamiento a 500 VUs
    { duration: '20s', target: 1500 }, // Rampa hasta 1,500 VUs simultáneos
    { duration: '30s', target: 1500 }, // Carga sostenida a 1,500 VUs (alta saturación)
    { duration: '15s', target: 0 },    // Rampa descendente
  ],
  thresholds: MASSIVE_SCALE_THRESHOLDS,
};

export function setup() {
  const masterAuth = registerAndLoginVu();
  if (!masterAuth) {
    throw new Error('Fallo al inicializar sesión maestra para prueba de carga masiva');
  }

  const payload = JSON.stringify({
    title: `Contrato de Escala Masiva 1500 VUs - ${Date.now()}`,
    category: 'SOFTWARE_DEVELOPMENT',
    freelancerEmail: masterAuth.creds.email,
    freelancerName: masterAuth.creds.fullName,
    clientEmail: 'enterprise_scale@loadtest.com',
    clientName: 'Global Enterprise Load Corp',
    clientTaxId: 'B-88776655',
    currency: 'USD',
    terms: {
      ipOwnershipHoldback: true,
      scopeCreepProtection: true,
      feedbackTimeoutHours: 48,
    },
    milestones: [
      {
        title: 'Fase 1: Infraestructura y Alta Concurrencia',
        description: 'Cluster Kubernetes y microservicios escalables',
        deliverableCriteria: 'Arquitectura validada a 1,500 VUs',
        amountCents: 500000,
        currency: 'USD',
      },
    ],
  });

  const createRes = http.post(`${CONFIG.API_URL}/api/v1/contracts`, payload, { headers: masterAuth.headers });
  const contract = createRes.json();
  const contractId = contract.id && contract.id.value ? contract.id.value : (contract.id || contract._id);

  return {
    masterAuth,
    contractId,
  };
}

export default function (data) {
  const isTransactionalVu = __VU % 5 === 0; // 20% de VUs son transaccionales, 80% son tráfico masivo SSR/lectura

  const clientIp = `10.${Math.floor(__VU / 250) + 1}.${__VU % 250}.${(__ITER % 250) + 1}`;
  const baseHeaders = {
    'X-Forwarded-For': clientIp,
  };

  if (!isTransactionalVu) {
    // ------------------------------------------------------------------
    // RUTA 1: 80% de VUs (~1,200 VUs) - Avalancha masiva de lectura y SSR
    // ------------------------------------------------------------------
    group('MassiveRead_SSR_And_Public', () => {
      // 1. Next.js 16 SSR Frontend Homepage
      const homeRes = http.get(CONFIG.WEB_URL, { headers: baseHeaders });
      check(homeRes, {
        'frontend SSR status is 200': (r) => r.status === 200,
      });

      // 2. Next.js Public Verification Page
      const verifyPageRes = http.get(`${CONFIG.WEB_URL}/verify`, { headers: baseHeaders });
      check(verifyPageRes, {
        'verify portal status is 200': (r) => r.status === 200,
      });

      // 3. API Public Contract Verification
      if (data && data.contractId) {
        const publicContractRes = http.get(`${CONFIG.API_URL}/api/v1/public/contracts/${data.contractId}`, {
          headers: baseHeaders,
        });
        check(publicContractRes, {
          'public contract status is 200': (r) => r.status === 200,
        });
      }

      // 4. API Infrastructure Deep Health
      const healthRes = http.get(`${CONFIG.API_URL}/health/readiness`, { headers: baseHeaders });
      check(healthRes, {
        'infrastructure readiness is 200': (r) => r.status === 200,
      });
    });

    sleep(Math.random() * 0.6 + 0.2); // Pausa breve de 200ms - 800ms para maximizar throughput
  } else {
    // ------------------------------------------------------------------
    // RUTA 2: 20% de VUs (~300 VUs) - Transacciones y creación de contratos
    // ------------------------------------------------------------------
    group('MassiveTransactional_Contracts', () => {
      const auth = getOrCreateVuSession();
      if (!auth) {
        sleep(1);
        return;
      }

      // 1. Listar Contratos
      const listRes = http.get(`${CONFIG.API_URL}/api/v1/contracts`, { headers: auth.headers });
      check(listRes, {
        'list contracts status is 200': (r) => r.status === 200,
      });

      // 2. Crear Contrato con Hitos
      const payload = JSON.stringify({
        title: `Contrato Escala VU-${__VU}-${Date.now()}`,
        category: 'SOFTWARE_DEVELOPMENT',
        freelancerEmail: auth.creds.email,
        freelancerName: auth.creds.fullName,
        clientEmail: `client_scale_${__VU}_${__ITER}@enterprise.com`,
        clientName: `Enterprise Scale Client ${__VU}`,
        clientTaxId: `B-${20000000 + __VU}`,
        currency: 'USD',
        terms: {
          ipOwnershipHoldback: true,
          scopeCreepProtection: true,
          feedbackTimeoutHours: 48,
        },
        milestones: [
          {
            title: 'Hito de Alta Concurrencia',
            description: 'Implementacion de microservicios y caching Redis',
            deliverableCriteria: 'Throughput verificado',
            amountCents: 350000,
            currency: 'USD',
          },
        ],
      });

      const createRes = http.post(`${CONFIG.API_URL}/api/v1/contracts`, payload, { headers: auth.headers });
      const createOk = check(createRes, {
        'contract created status is 201': (r) => r.status === 201,
      });

      if (createOk) {
        const body = createRes.json();
        const newContractId = body.id && body.id.value ? body.id.value : (body.id || body._id);
        if (newContractId) {
          // 3. Consultar Detalle y Resumen de Custodia (Escrow)
          const escrowRes = http.get(`${CONFIG.API_URL}/api/v1/contracts/${newContractId}/escrow`, {
            headers: auth.headers,
          });
          check(escrowRes, {
            'escrow status is 200': (r) => r.status === 200,
          });
        }
      }
    });

    sleep(Math.random() * 2 + 2); // Pausa realista de 2s - 4s entre contratos
  }
}

export function handleSummary(data) {
  return {
    'reports/massive-scale-summary.html': generateHtmlReport(
      data,
      'IntelliContracts - Massive Concurrency Stress Test (1,500 VUs)'
    ),
    stdout: textSummary(data),
  };
}

function textSummary(data) {
  const reqs = data.metrics.http_reqs ? data.metrics.http_reqs.values.count : 0;
  const p95 = data.metrics.http_req_duration ? data.metrics.http_req_duration.values['p(95)'].toFixed(2) : 0;
  const err = data.metrics.http_req_failed ? (data.metrics.http_req_failed.values.rate * 100).toFixed(2) : 0;
  const rps = data.metrics.http_reqs ? (data.metrics.http_reqs.values.rate).toFixed(2) : 0;
  return `\n>>> [MASSIVE SCALE 1,500 VUs COMPLETED] Total Reqs: ${reqs} | RPS: ${rps} | p95: ${p95}ms | Error Rate: ${err}%\n`;
}
