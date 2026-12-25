// tests/load/config/environments.js
export const CONFIG = {
  API_URL: __ENV.BASE_API_URL || 'http://api:3001',
  WEB_URL: __ENV.BASE_WEB_URL || 'http://web:3000',
  DEFAULT_PASSWORD: 'Password123!@#',
};
