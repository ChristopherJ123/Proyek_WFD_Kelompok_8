const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(process.argv[2]);
const read = file => fs.readFileSync(path.join(dir, file), 'utf8');
const plan = require('./capacity.json');
const resources = JSON.parse(read('resources.json'));
const workers = JSON.parse(read('workers.json'));
const points = [];
let epoch;
for (const line of read('events.jsonl').split(/\r?\n/)) {
    if (!line.includes('capacity_')) continue;
    const { type, metric, data } = JSON.parse(line);
    if (type !== 'Point') continue;
    if (metric === 'capacity_start') epoch = data.value;
    if (metric === 'capacity_ms') points.push({ ...data.tags, ms: data.value, t: +data.tags.second });
}
if (!epoch || new Set(workers).size !== 4) throw Error('Missing start time or PHP workers');
function p95(records) {
    if (!records.length) return null;
    const values = records.map(r => r.ms).sort((a,b) => a-b);
    const index = (values.length-1)*0.95;
    const lo = Math.floor(index);
    return values[lo] + (values[Math.ceil(index)] - values[lo]) * (index - lo);
}
function measure(name, target, from, duration) {
    const until = from + duration;
    const rows = points.filter(r => r.t >= from && r.t < until);
    const samples = resources.filter(r => r.time >= epoch + from*1000 && r.time < epoch + until*1000);
    if (!rows.length || !samples.length) throw Error('Missing observations: ' + name);
    const good = rows.filter(r => r.ok === 'true').length;
    const errors = rows.filter(r => r.httpOK !== 'true').length;
    const read95 = p95(rows.filter(r => r.kind === 'read'));
    const write95 = p95(rows.filter(r => r.kind === 'write'));
    const actors = new Set(rows.map(r => r.actor)).size;
    const operations = {};
    for (const row of rows) operations[row.op] = (operations[row.op] || 0) + 1;
    return {
        name, from, duration, target, actors, requests: rows.length, successful: good,
        errors, invalid: rows.length-good, rps: good/duration, read95, write95, overall95: p95(rows),
        cpu: samples.reduce((s,r) => s+r.cpu,0)/samples.length,
        peakMiB: Math.max(...samples.map(r => r.mib)), operations,
        pass: actors === target && good === rows.length && errors/rows.length < 0.01
            && read95 !== null && read95 < 1000 && write95 !== null && write95 < 1500,
    };
}
let time = 0;
const stages = plan.map(([name, target, duration]) => {
    const row = measure(name, target, time, duration);
    time += duration;
    return row;
});
const normal = stages[0];
const recovery = stages.at(-1);
if (Math.max(...points.map(p=>p.t)) < time-4 || stages.reduce((n,r)=>n+r.requests,0) !== points.length) {
    throw Error('Incomplete test or unassigned requests');
}
const windows = [];
for (let i=0; i<4; i++) {
    const w = measure('recovery ' + (15*i) + '–' + (15*i+15) + ' s', 5, recovery.from + 15*i, 15);
    w.pass = w.pass && w.rps >= normal.rps*0.8 && w.overall95 <= normal.overall95*1.25;
    windows.push(w);
}
const sustained = windows.findIndex((w,i) => i < 3 && windows.slice(i).every(t => t.pass));
const stress = stages.filter(s => s.name.startsWith('stress'));
const tests = {
    'PERF-14': normal.pass && Object.keys(normal.operations).length === 9,
    'PERF-15': stress.every(s => s.pass),
    'PERF-16': stages.find(s=>s.name === 'spike').pass,
    'PERF-17': sustained >= 0,
};
const result = { tests, stages, windows, firstBreachVU: stress.find(s=>!s.pass)?.target ?? null,
    recoveryConfirmedSeconds: sustained < 0 ? null : (sustained + 2)*15, requests: points.length,
    errors: stages.reduce((n,r)=>n+r.errors,0), invalid: stages.reduce((n,r)=>n+r.invalid,0) };
fs.writeFileSync(path.join(dir,'summary.json'), JSON.stringify(result,null,2));
const status = pass => '<b class="' + (pass?'ok':'bad') + '">' + (pass?'Lulus':'Gagal') + '</b>';
const table = rows => `<div><table><thead><tr><th>Tahap</th><th>VU</th><th>N</th><th>p95 baca</th>
<th>p95 tulis</th><th>p95 semua</th><th>Sukses/dtk</th><th>HTTP gagal</th><th>Cek gagal</th><th>CPU</th><th>MiB</th><th>Hasil</th></tr></thead>
<tbody>${rows.map(r => `<tr><td>${r.name}</td><td>${r.actors}</td><td>${r.requests}</td>
<td>${Math.round(r.read95)}</td><td>${Math.round(r.write95)}</td><td>${Math.round(r.overall95)}</td>
<td>${r.rps.toFixed(2)}</td><td>${r.errors}</td><td>${r.invalid}</td><td>${r.cpu.toFixed(1)}%</td>
<td>${Math.round(r.peakMiB)}</td><td>${status(r.pass)}</td></tr>`).join('')}</tbody></table></div>`;
const max = Math.max(...stages.map(r=>r.read95),1000);
const bars = stages.map(r=>`<section><span>${r.name}</span><div><i style="width:${100*r.read95/max}%;background:${r.read95<1000?'#147867':'#be4928'}"></i></div><span>${Math.round(r.read95)} ms</span></section>`).join('');
const html = `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>WHY? · Beban campuran</title><style>
body{max-width:1190px;margin:3% auto;padding:0 3%;font:16px/1.5 system-ui;color:#16374a}
table{width:100%;border-collapse:collapse;white-space:nowrap;font-size:14px}
th,td{text-align:right;padding:9px;border-bottom:1px solid #dbe6eb}th{color:white;background:#16374a}
th:first-child,td:first-child{text-align:left}div{overflow:auto}.ok{color:#147867}.bad{color:#be4928}
section{display:grid;grid-template-columns:100px 1fr 95px;align-items:center;gap:10px}
section div{background:#eef4f6}i{display:block;height:15px}a{color:#145586}
</style><small>WHY? / STQA / MILESTONE 19</small><h1>Beban campuran dan pemulihan</h1>
<p>${Object.entries(tests).map(([id, pass])=>id+' '+status(pass)).join(' · ')}</p>
<p>${result.requests} permintaan terukur · ${result.errors} kesalahan HTTP · ${result.invalid} cek gagal · 4 worker PHP</p>
<h2>p95 permintaan baca per tahap</h2>${bars}
<h2>Hasil per tahap</h2>${table(stages)}
<p>Durasi dalam ms. Target p95 baca &lt; 1.000 ms dan tulis &lt; 1.500 ms, kesalahan HTTP &lt; 1% dan semua cek lulus. Tahap settle memisahkan stress dan lonjakan.</p>
<p>CPU rata-rata dan puncak jumlah working set berasal dari Nginx, PHP dan MySQL lokal. Permintaan dikelompokkan berdasarkan waktu mulai. Laju sukses menghitung permintaan valid dibagi durasi tahap.</p>
<h2>Pemulihan pada 5 VU</h2>${table(windows)}
<p>Dua jendela 15 detik berturut-turut harus memenuhi target dasar, p95 gabungan ≤ ${(normal.overall95*1.25).toFixed(1)} ms dan laju sukses ≥ ${(normal.rps*0.8).toFixed(2)}/detik, serta tetap memenuhi sampai akhir. Konfirmasi pemulihan: ${result.recoveryConfirmedSeconds === null ? 'belum tercapai' : result.recoveryConfirmedSeconds+' detik'}.</p>
<p><a href="summary.json">Ringkasan</a> · <a href="resources.json">Sampel sumber daya</a> · <a href="k6.json">Metrik k6 termasuk persiapan</a></p></html>`;
fs.writeFileSync(path.join(dir,'index.html'),html);
fs.writeFileSync(path.join(dir,'..','capacity.html'),html.replaceAll('href="','href="'+path.basename(dir)+'/'));
console.log(JSON.stringify(tests));
if (!Object.values(tests).every(Boolean)) process.exitCode = 1;
