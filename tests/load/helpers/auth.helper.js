// tests/load/helpers/auth.helper.js
import http from 'k6/http';
import { check } from 'k6';
import { CONFIG } from '../config/environments.js';

// Cache de sesión por Virtual User para simular comportamiento realista de usuario autenticado
const vuSessions = {};

/**
 * Creates dynamic user credentials per Virtual User with unique IP
 */
export function getVuCredentials() {
  const vu = typeof __VU !== 'undefined' ? __VU : 0;
  const iter = typeof __ITER !== 'undefined' ? __ITER : 0;
  const uniqueId = `${vu}_${iter}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  return {
    email: `load_${uniqueId}@loadtest.com`,
    password: CONFIG.DEFAULT_PASSWORD,
    fullName: `VU Engineer ${vu}`,
    ip: `10.${Math.floor(vu / 250) + 1}.${vu % 250}.${(iter % 250) + 1}`,
  };
}

/**
 * Registers and authenticates a dynamic VU, returning the Bearer token
 */
export function registerAndLoginVu() {
  const creds = getVuCredentials();

  const headers = {
    'Content-Type': 'application/json',
    'X-Forwarded-For': creds.ip,
  };

  // 1. Register User
  const registerPayload = JSON.stringify({
    email: creds.email,
    password: creds.password,
    fullName: creds.fullName,
  });

  const regRes = http.post(`${CONFIG.API_URL}/api/v1/auth/register`, registerPayload, { headers });
  
  const regOk = check(regRes, {
    'auth/register status is 201': (r) => r.status === 201,
  });

  if (!regOk) {
    // Si ya existe o fallback, intentar login directo
    const loginPayload = JSON.stringify({
      email: creds.email,
      password: creds.password,
    });
    const loginRes = http.post(`${CONFIG.API_URL}/api/v1/auth/login`, loginPayload, { headers });
    if (loginRes.status === 200) {
      const body = loginRes.json();
      return { token: body.accessToken, creds, headers: { ...headers, Authorization: `Bearer ${body.accessToken}` } };
    }
    return null;
  }

  const regBody = regRes.json();
  const token = regBody.accessToken;

  return {
    token,
    creds,
    headers: {
      ...headers,
      Authorization: `Bearer ${token}`,
    },
  };
}

/**
 * Re-uses or initializes the VU session to avoid hitting auth rate limits
 */
export function getOrCreateVuSession() {
  if (vuSessions[__VU]) {
    return vuSessions[__VU];
  }
  const session = registerAndLoginVu();
  if (session && session.token) {
    vuSessions[__VU] = session;
  }
  return session;
}

