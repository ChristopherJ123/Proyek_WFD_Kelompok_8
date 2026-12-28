const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(process.argv[2]);
const { points, stages, measure } = require('./mixed-metrics.cjs')(dir, require('./little.json'));
const think = 1, tolerancePct = 5;
if (points.some(p => !Number.isFinite(+p.begin) || !Number.isFinite(+p.end) || +p.end < +p.begin)) {
    throw Error('Missing or invalid request intervals');
}
const rows = stages.map(({ name, target, from, duration }) => {
    const seconds = duration - 15;
    const start = (from + 10) * 1000;
    const stop = start + seconds * 1000;
    // Integrate active HTTP calls, clipping both edges of the observation window.
    const activeMs = points.reduce((sum, p) =>
        sum + Math.max(0, Math.min(stop, +p.end) - Math.max(start, +p.begin)), 0);
    const observed = activeMs / (seconds * 1000);
    const completed = points.filter(p => +p.end >= start && +p.end < stop);
    if (!completed.length || !observed) throw Error('Empty window ' + name);
    const rate = completed.length / seconds;
    const mean = completed.reduce((sum, p) => sum + p.ms, 0) / completed.length / 1000;
    const predicted = rate * mean;
    const users = rate * (mean + think);
    const errorL = 100 * Math.abs(predicted - observed) / observed;
    const errorN = 100 * Math.abs(users - target) / target;
    const sample = measure(name, target, start / 1000, seconds);
    const pass = errorL <= tolerancePct && errorN <= tolerancePct && sample.pass &&
        completed.every(p => p.ok === 'true') && Object.keys(sample.operations).length === 9;
    return { name, target, completed: completed.length, rate, mean, observed, predicted,
        errorL, users, errorN, byStart: sample, pass };
});
const result = { run: path.basename(dir), think, tolerancePct, rows };
const fmt = (x, digits = 3) => x.toLocaleString('id-ID', { maximumFractionDigits: digits, minimumFractionDigits: digits });
const bar = (value, max, color) =>
    '<i style="background:'+color+';width:'+100*value/max+'%"></i>';
const html = `<!doctype html><html lang="id"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>WHY? · Little’s Law</title><style>
body{margin:4vw auto;padding:0 3%;max-width:1100px;font:16px/1.6 system-ui;color:#143650}
div{overflow:auto}table{width:100%;border-collapse:collapse;white-space:nowrap}
td,th{text-align:right;padding:10px;border-bottom:1px solid #cddae3}th{background:#eff5fa}
i{display:block;height:10px;margin:5px 0}section{margin:16px 0;max-width:720px}
a,.ok{color:#006955}.bad{color:#af3018}</style>
<small>WHY? · STQA · BAB 6 · MILESTONE 21</small><h1>Little’s Law pada beban campuran</h1>
<p>Setiap tahap memakai 10 detik pemanasan, 60 detik pengamatan dan 5 detik penutup.
Satu tindakan per iterasi dengan jeda Z = 1 detik. X menghitung respons selesai per detik. W adalah rata-rata durasi HTTP dalam detik.</p>
<div><table><tr><th>Kasus</th><th>VU</th><th>Selesai</th><th>X</th><th>W</th><th>L terukur</th><th>XW</th><th>Deviasi L</th><th>X(W+Z)</th><th>Deviasi VU</th><th>Hasil</th></tr>
${rows.map(r => `<tr><td>${r.name}</td><td>${r.target}</td><td>${r.completed}</td>
<td>${fmt(r.rate)}</td><td>${fmt(r.mean,4)}</td><td>${fmt(r.observed)}</td><td>${fmt(r.predicted)}</td>
<td>${fmt(r.errorL,2)}%</td><td>${fmt(r.users)}</td><td>${fmt(r.errorN,2)}%</td>
<td class="${r.pass?'ok':'bad'}">${r.pass?'Lulus':'Gagal'}</td></tr>`).join('')}</table></div>
<h2>Rata-rata permintaan aktif</h2><p>Hijau menunjukkan waktu aktif terukur. Biru menunjukkan estimasi XW. Skala sama untuk ketiga tahap.</p>
${rows.map(r => `<section>${r.name} · ${r.target} VU
${bar(r.observed,10,'#007964')}${bar(r.predicted,10,'#2869b4')}</section>`).join('')}
<p>Target kedua deviasi ≤ 5%. L terukur menjumlahkan durasi panggilan HTTP yang beririsan dengan jendela pengamatan dan membaginya dengan 60 detik. Batas waktu jendela dan biaya pemrosesan di klien dapat menimbulkan selisih.</p>
<h2>Validasi permintaan berdasarkan waktu mulai</h2>
<p>Target p95 baca &lt; 1.000 ms dan tulis &lt; 1.500 ms, seluruh cek lulus, sembilan tindakan terwakili dan jumlah VU sesuai target.</p>
${rows.map(({name,byStart:s}) => `<p>${name} · ${s.successful}/${s.requests} valid · ${s.actors} VU · ${Object.keys(s.operations).length} tindakan · p95 baca ${fmt(s.read95 ?? NaN,0)} ms · tulis ${fmt(s.write95 ?? NaN,0)} ms</p>`).join('')}
</html>`;
for (const [file, data] of [['html', html], ['json', JSON.stringify(result,null,2)]]) {
    fs.writeFileSync(path.join(dir, file === 'html' ? 'index.html' : 'summary.json'), data);
    fs.writeFileSync(path.join(dir, '..', 'little.' + file), data);
}
require('./final-report.cjs')(path.dirname(dir));
console.table(rows.map(({byStart,...r}) => r));
if (rows.some(r => !r.pass)) process.exitCode = 1;
