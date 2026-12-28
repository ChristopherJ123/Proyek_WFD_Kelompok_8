// Regenerate the portable report from k6 handleSummary JSON files.
const fs = require('node:fs');
const path = require('node:path');
const folder = path.resolve(process.argv[2]);
const multi = fs.existsSync(path.join(folder, 'workers.json'));
const files = fs.readdirSync(folder).filter(f => /^(smoke|baseline-[123])-PERF-0[123]\.json$/.test(f));
if (![3, 12].includes(files.length)) throw Error('Hasil k6 belum lengkap');
const rows = files.map(file => {
    const { metrics: m, state } = JSON.parse(fs.readFileSync(path.join(folder, file)));
    const [mode, scenario] = file.slice(0, -5).split('-PERF-');
    const thresholds = Object.values(m).flatMap(metric => Object.values(metric.thresholds || {}));
    return {
        file, mode, scenario: 'PERF-' + scenario,
        pass: m.iterations.values.count > 0 && m.checks.values.passes > 0
            && thresholds.length >= (mode === 'smoke' ? 2 : 3) && thresholds.every(t => t.ok),
        iterations: m.iterations.values.count, requests: m.http_reqs.values.count,
        seconds: state.testRunDurationMs / 1000, rps: m.http_reqs.values.rate,
        checks: m.checks.values.passes, failedChecks: m.checks.values.fails,
        httpErrorRate: m.http_req_failed.values.rate, ms: m.operation_ms.values,
    };
}).sort((a,b) => a.scenario.localeCompare(b.scenario) || b.mode.localeCompare(a.mode));
const write = (name, body) => fs.writeFileSync(path.join(folder, name), body);
write('summary.json', JSON.stringify(rows, null, 2));
const format = value => value?.toFixed(1) ?? '—';
const section = (title, group) => `<h2>${title}</h2>
<table><thead><tr><th>Skenario</th><th>Putaran</th><th>Hasil</th><th>Operasi</th><th>HTTP</th>
<th>HTTP/detik</th><th>Rerata ms</th><th>p95 ms</th><th>p99 ms</th><th>Error HTTP</th><th>Cek gagal</th></tr></thead><tbody>
${group.map(r => `<tr><td><a href="${r.file}">${r.scenario}</a></td><td>${r.mode}</td>
<td class="${r.pass ? 'ok' : 'fail'}">${r.pass ? 'Lulus' : 'Gagal'}</td>
<td>${r.iterations}</td><td>${r.requests}</td><td>${format(r.rps)}</td><td>${format(r.ms.avg)}</td>
<td>${format(r.ms['p(95)'])}</td><td>${format(r.ms['p(99)'])}</td>
<td>${(r.httpErrorRate * 100).toFixed(2)}%</td><td>${r.failedChecks}</td></tr>`).join('')}
</tbody></table>`;
const baseline = rows.filter(r => r.mode !== 'smoke');
write('index.html', `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>WHY? · Kinerja HTTP</title><style>
body{margin:4vw auto;padding:0 4%;max-width:1160px;background:#f4f7fa;color:#182e44;font:16px/1.55 system-ui}
h1{margin:.2em 0}h2{margin:1.6em 0 .4em}small,a{color:#185f91}table{width:100%;border-collapse:collapse;background:white;font-size:14px}
th,td{padding:10px 8px;text-align:right;border-bottom:1px solid #d9e3eb;white-space:nowrap}
th{background:#163752;color:white}td:first-child,th:first-child{text-align:left}.ok{color:#086648}.fail{background:#ffe4d9;color:#9a2312}
</style><small>STQA / MILESTONE 16 / GRAFANA K6</small><h1>Kinerja HTTP forum WHY?</h1>
<p>1 pengguna virtual · Laravel dan MySQL lokal · <a href="summary.json">Ringkasan JSON</a></p>
<p><b>PERF-01</b> Formulir masuk, autentikasi dan dashboard (3 permintaan).
<b>PERF-02</b> Explore sebagai tamu. <b>PERF-03</b> Detail postingan dan komentar sebagai tamu.</p>
<p>Setiap cek fungsional harus lulus dan tingkat kegagalan HTTP harus di bawah 1%. Klik ID untuk melihat metrik asli.</p>
${section('Smoke · satu operasi per skenario', rows.filter(r => r.mode === 'smoke'))}
${baseline.length ? section('Baseline · 30 detik per putaran', baseline) : ''}
<p>Ambang p95 hanya berlaku untuk baseline. PERF-01 di bawah 1.500 ms untuk seluruh alur.
PERF-02 dan PERF-03 masing-masing di bawah 1.000 ms. Jeda satu detik setiap iterasi baseline memengaruhi laju permintaan.</p>
<p>${multi ? 'Nginx dan 4 worker PHP FastCGI' : 'Server PHP satu proses'}. Hasil ini tidak mengukur kapasitas serentak atau waktu render browser.</p></html>`);
// Keep a stable demo link to the last complete run, even after a smoke-only run.
const id = path.basename(folder);
if (baseline.length === 9 && /^[0-9a-f]{32}$/.test(id)) {
    const html = fs.readFileSync(path.join(folder, 'index.html'), 'utf8');
    fs.writeFileSync(path.join(folder, '..', multi ? 'baseline-workers.html' : 'index.html'), html.replaceAll('href="', 'href="' + id + '/'));
}
console.log(path.join(folder, 'index.html'));
