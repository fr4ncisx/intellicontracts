// tests/load/config/thresholds.js
export const ENTERPRISE_THRESHOLDS = {
  // General HTTP SLOs
  http_req_failed: ['rate<0.01'], // menos del 1% de errores
  http_req_duration: ['p(95)<250', 'p(99)<500'], // 95% < 250ms, 99% < 500ms
};

export const PDF_THRESHOLDS = {
  // Heavy Compute (Chromium) SLOs
  http_req_failed: ['rate<0.02'],
  http_req_duration: ['p(95)<3500', 'p(99)<6000'], // 95% < 3.5s
};

export const SPIKE_THRESHOLDS = {
  // Sudden Traffic Surge SLOs
  http_req_failed: ['rate<0.02'],
  http_req_duration: ['p(95)<500', 'p(99)<1200'],
};

export const USER_JOURNEY_THRESHOLDS = {
  // E2E Lifecycle with transactional multi-table writes, hashing and queries under 50 concurrent VUs
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<3000', 'p(99)<4500'],
};

export const MASSIVE_SCALE_THRESHOLDS = {
  // Extreme Concurrency (1,500 VUs) Mixed Workload
  http_req_failed: ['rate<0.05'], // menos del 5% de errores bajo saturación extrema
  http_req_duration: ['p(95)<2500', 'p(99)<5000'],
};


