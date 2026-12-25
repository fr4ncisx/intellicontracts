// tests/load/helpers/html-report.js
/**
 * Self-contained, zero-dependency Dark Mode HTML Reporter for k6
 */
export function generateHtmlReport(data, title = 'IntelliContracts Load Test Report') {
  const reqMetrics = data.metrics.http_req_duration ? data.metrics.http_req_duration.values : {};
  const reqTotal = data.metrics.http_reqs ? data.metrics.http_reqs.values.count : 0;
  const reqFailed = data.metrics.http_req_failed ? data.metrics.http_req_failed.values.rate : 0;
  const vusMax = data.metrics.vus_max ? data.metrics.vus_max.values.value : (data.metrics.vus ? data.metrics.vus.values.value : 0);

  const p95 = reqMetrics['p(95)'] ? reqMetrics['p(95)'].toFixed(2) : '0';
  const p99 = reqMetrics['p(99)'] ? reqMetrics['p(99)'].toFixed(2) : '0';
  const avg = reqMetrics.avg ? reqMetrics.avg.toFixed(2) : '0';
  const min = reqMetrics.min ? reqMetrics.min.toFixed(2) : '0';
  const max = reqMetrics.max ? reqMetrics.max.toFixed(2) : '0';
  const failPercent = (reqFailed * 100).toFixed(2);

  const checksPassed = data.metrics.checks ? data.metrics.checks.values.passes : 0;
  const checksFailed = data.metrics.checks ? data.metrics.checks.values.fails : 0;
  const checksTotal = checksPassed + checksFailed;
  const checksRate = checksTotal > 0 ? ((checksPassed / checksTotal) * 100).toFixed(1) : '100';

  const dateStr = new Date().toISOString();

  // Thresholds section
  let thresholdsRows = '';
  if (data.root_group && data.root_group.thresholds) {
    for (const [key, val] of Object.entries(data.root_group.thresholds)) {
      const ok = val.ok;
      thresholdsRows += `
        <tr>
          <td style="padding: 10px 14px; border-bottom: 1px solid #1f2937;"><code>${key}</code></td>
          <td style="padding: 10px 14px; border-bottom: 1px solid #1f2937; text-align: right;">
            <span style="display: inline-block; padding: 2px 10px; border-radius: 9999px; font-size: 12px; font-weight: 600; background: ${ok ? '#064e3b' : '#7f1d1d'}; color: ${ok ? '#34d399' : '#f87171'};">
              ${ok ? 'PASSED' : 'FAILED'}
            </span>
          </td>
        </tr>`;
    }
  }

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background-color: #0b0f19; color: #e2e8f0; padding: 32px 16px; }
    .container { max-width: 1000px; margin: 0 auto; }
    .header { margin-bottom: 28px; border-bottom: 1px solid #1e293b; padding-bottom: 16px; }
    .title { font-size: 24px; font-weight: 700; color: #f8fafc; display: flex; align-items: center; gap: 10px; }
    .badge { font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 6px; background: #3b82f6; color: #fff; }
    .meta { font-size: 13px; color: #94a3b8; margin-top: 6px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-bottom: 28px; }
    .card { background: #131d31; border: 1px solid #1e293b; border-radius: 10px; padding: 18px; }
    .card-label { font-size: 12px; color: #94a3b8; text-transform: uppercase; font-weight: 600; letter-spacing: 0.05em; }
    .card-value { font-size: 24px; font-weight: 700; color: #f8fafc; margin-top: 6px; }
    .card-sub { font-size: 12px; margin-top: 4px; color: #64748b; }
    .status-good { color: #10b981; }
    .status-warn { color: #f59e0b; }
    .status-danger { color: #ef4444; }
    .section { background: #131d31; border: 1px solid #1e293b; border-radius: 10px; padding: 20px; margin-bottom: 24px; }
    .section-title { font-size: 16px; font-weight: 600; color: #f1f5f9; margin-bottom: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { text-align: left; padding: 10px 14px; background: #0f172a; color: #94a3b8; font-weight: 600; border-bottom: 1px solid #1e293b; }
    td { padding: 10px 14px; border-bottom: 1px solid #1e293b; color: #cbd5e1; }
    .footer { text-align: center; font-size: 12px; color: #64748b; margin-top: 32px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="title">
        <span>${title}</span>
        <span class="badge">Grafana k6</span>
      </div>
      <div class="meta">Ejecutado: ${dateStr} | IntelliContracts Enterprise Load Suite</div>
    </div>

    <div class="grid">
      <div class="card">
        <div class="card-label">Peticiones Totales</div>
        <div class="card-value">${reqTotal.toLocaleString()}</div>
        <div class="card-sub">Max VUs: ${vusMax}</div>
      </div>
      <div class="card">
        <div class="card-label">Tasa de Error</div>
        <div class="card-value ${parseFloat(failPercent) > 1 ? 'status-danger' : 'status-good'}">${failPercent}%</div>
        <div class="card-sub">Failed: ${(reqTotal * reqFailed).toFixed(0)} reqs</div>
      </div>
      <div class="card">
        <div class="card-label">Latencia p(95)</div>
        <div class="card-value ${parseFloat(p95) > 350 ? 'status-warn' : 'status-good'}">${p95} ms</div>
        <div class="card-sub">SLO target: &lt; 250ms</div>
      </div>
      <div class="card">
        <div class="card-label">Latencia p(99)</div>
        <div class="card-value ${parseFloat(p99) > 800 ? 'status-warn' : 'status-good'}">${p99} ms</div>
        <div class="card-sub">Average: ${avg} ms</div>
      </div>
      <div class="card">
        <div class="card-label">Checks Aprobados</div>
        <div class="card-value ${checksFailed > 0 ? 'status-warn' : 'status-good'}">${checksRate}%</div>
        <div class="card-sub">${checksPassed} / ${checksTotal} pasados</div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Distribución de Latencias HTTP</div>
      <table>
        <thead>
          <tr>
            <th>Métrica</th>
            <th>Duración</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>Mínima (min)</td><td><strong>${min} ms</strong></td></tr>
          <tr><td>Promedio (avg)</td><td><strong>${avg} ms</strong></td></tr>
          <tr><td>Percentil 95 (p95)</td><td><strong class="${parseFloat(p95) > 350 ? 'status-warn' : 'status-good'}">${p95} ms</strong></td></tr>
          <tr><td>Percentil 99 (p99)</td><td><strong class="${parseFloat(p99) > 800 ? 'status-warn' : 'status-good'}">${p99} ms</strong></td></tr>
          <tr><td>Máxima (max)</td><td><strong>${max} ms</strong></td></tr>
        </tbody>
      </table>
    </div>

    ${thresholdsRows ? `
    <div class="section">
      <div class="section-title">Umbrales de Calidad (SLOs)</div>
      <table>
        <thead>
          <tr>
            <th>Regla de Threshold</th>
            <th style="text-align: right;">Estado</th>
          </tr>
        </thead>
        <tbody>
          ${thresholdsRows}
        </tbody>
      </table>
    </div>` : ''}

    <div class="footer">
      IntelliContracts High-Performance & Security Engineering • Generated with Grafana k6
    </div>
  </div>
</body>
</html>`;
}
