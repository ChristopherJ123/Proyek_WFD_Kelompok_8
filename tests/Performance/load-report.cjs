const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(process.argv[2]);
const read = name => JSON.parse(fs.readFileSync(path.join(dir, name + '.json')));
const workers = read('workers');
const analyzed = fs.existsSync(path.join(dir, 'statistics.tsv'));
const stages = ['vu1', 'vu5', 'vu10'].map(read);
const size = stages[0].volume;
if (!['small', 'medium', 'large'].includes(size) || new Set(workers).size !== 4
    || stages.some((s,i) => s.volume !== size || s.vus !== [1,5,10][i] || s.rows.length !== 8)) {
    throw Error('Incomplete run');
}
const labels = ['Dashboard', 'Popular', 'Explore acak', 'Explore tanggal', 'Pencarian cocok',
    'Pencarian kosong', 'Diskusi 2 komentar', 'Diskusi 40 komentar'];
const summary = stages.map(({ vus, rows, data }) => ({
    vus, rows, requests: rows.reduce((n,r) => n+r.count, 0),
    checks: data.metrics.checks.values, rate: data.metrics.iterations.values.rate,
}));
const table = stages[0].rows.map(({ key }, i) => {
    const cells = stages.map(s => {
        const r = s.rows[i];
        if (r.key !== key) throw Error('Unexpected variant');
        return `<td class="${r.pass ? 'pass' : 'fail'}">${r.ms.toFixed(1)} ms · ${r.pass ? 'Lulus' : 'Gagal'}<br><small>${r.count} sampel</small></td>`;
    });
    return `<tr><th>PERF-${key.slice(0,2)} · ${labels[i]}</th>${cells.join('')}</tr>`;
}).join('');
const html = `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>WHY? · Uji beban ${size}</title>
<style>body{font:16px/1.5 system-ui;margin:4% auto;max-width:1040px;padding:0 4%;color:#17354a}
table{width:100%;border-collapse:collapse}td,th{padding:10px;border-bottom:1px solid #ddd;text-align:left}
thead{background:#153c56;color:white}.pass{background:#e2f6ef}.fail{background:#ffede7;color:#8a2810}small{color:#486276}a{color:#145586}</style>
<small>WHY? / STQA / MILESTONE 17</small><h1>Waktu respons p95 · ${size}</h1>
<p>Nginx dan 4 worker PHP FastCGI · MySQL lokal · jeda 1 detik. Semua varian dijalankan bergiliran dalam satu profil beban per tahap.</p>
<p>${analyzed ? '<a href="statistics.tsv">Statistik tabel diperbarui sebelum smoke</a>' : 'Statistik tabel mengikuti pengaturan bawaan MySQL.'}</p>
<table><thead><tr><th>Operasi</th>${stages.map(s=>'<th>'+s.vus+' VU</th>').join('')}</tr></thead><tbody>${table}</tbody></table>
<p>Target per varian adalah p95 di bawah 1.000 ms, kegagalan HTTP di bawah 1%, dan semua pemeriksaan isi lulus. Sampel kecil hanya memberi indikasi awal.</p>
<h2>Data tiap tahap</h2>${summary.map(s=>`<p><a href="vu${s.vus}.json">${s.vus} VU</a> · ${s.requests} permintaan terukur · ${s.checks.fails} cek gagal</p>`).join('')}
<p><a href="summary.json">Ringkasan JSON</a> · <a href="smoke.json">Smoke</a> · <a href="workers.json">PID worker</a></p></html>`;
fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify({size, workers, summary}, null, 2));
fs.writeFileSync(path.join(dir, 'index.html'), html);
fs.writeFileSync(path.join(dir, '..', 'load-' + size + '.html'),
    html.replaceAll('href="', 'href="' + path.basename(dir) + '/'));
