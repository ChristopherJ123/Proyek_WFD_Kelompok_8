const fs = require('node:fs');
const path = require('node:path');
const folder = path.resolve(process.argv[2]);
const read = name => JSON.parse(fs.readFileSync(path.join(folder, name + '.json')));
const workers = read('workers');
if (new Set(workers).size !== 4) throw Error('Missing workers');
const labels = ['Vote', 'Keanggotaan', 'Komentar', 'Kirim pesan', 'Baca pesan', 'Daftar notifikasi', 'Tandai dibaca'];
const stages = [1,5,10].filter(n => fs.existsSync(path.join(folder, 'tx-' + n + '.json')));
const db = [0, ...stages].map(n => ({ n, result: read('db-' + n) }));
const results = stages.map(n => {
    const { rows, data } = read('tx-' + n);
    const checks = data.metrics.checks.values;
    const requests = rows.reduce((total, row) => total + row.count, 0);
    const pass = rows.length === 7 && rows.every(r => r.pass) && checks.fails === 0
        && checks.passes === requests && data.metrics.iterations.values.count === 3*n;
    return { n, rows, requests, checks, pass };
});
const pass = results.every(r => r.pass) && db.every(d => Object.values(d.result).every(c => c.pass));
const summary = { workers, results, db, pass };
fs.writeFileSync(path.join(folder,'summary.json'), JSON.stringify(summary, null, 2));
const table = results[0].rows.map(({key}, i) => {
    const cells = results.map(s => {
        const row = s.rows[i];
        return `<td class="${row.pass ? 'ok' : 'bad'}">${row.ms?.toFixed(1) ?? '—'} ms · n=${row.count}</td>`;
    });
    return '<tr><th>PERF-' + key.slice(0,2) + ' · ' + labels[i] + '</th>' + cells.join('') + '</tr>';
}).join('');
const counts = Object.keys(db[0].result).map(key => {
    const cells = db.map(d => {
        const r = d.result[key];
        return `<td class="${r.pass ? 'ok' : 'bad'}">${r.actual} / ${r.expected}</td>`;
    });
    return '<tr><th>' + key + '</th>' + cells.join('') + '</tr>';
}).join('');
const html = `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>WHY? · Konsistensi transaksi</title><style>body{max-width:1020px;margin:4% auto;padding:0 4%;font:16px/1.5 system-ui;color:#15364c}
table{width:100%;border-collapse:collapse}th,td{padding:10px;border:2px solid white;text-align:left}th{background:#dfebf4}thead th{background:#15364c;color:white}
.ok{background:#e0f6ef}.bad{background:#ffded6;color:#882206}a{color:inherit}</style>
<small>WHY? / STQA / MILESTONE 18</small><h1>Transaksi serentak · ${pass ? 'Lulus' : 'Gagal'}</h1>
<p>4 worker PHP · 3 putaran per pengguna · ${results.reduce((n,r)=>n+r.requests,0)} permintaan terukur · <a href="summary.json">Ringkasan JSON</a></p>
<h2>Waktu respons p95</h2><p>Ambang baca &lt; 1.000 ms dan tulis &lt; 1.500 ms. n menunjukkan jumlah sampel. Login di luar pengukuran.</p>
<table><thead><tr><th>Operasi</th>${stages.map(n=>'<th><a href="tx-'+n+'.json">'+n+' VU</a></th>').join('')}</tr></thead>${table}</table>
<h2>Verifikasi MySQL</h2><p>Baris aktual / harapan kumulatif. Warna merah menunjukkan ketidaksesuaian. Klik judul kolom untuk memeriksa isi yang hilang atau berlebih.</p>
<table><thead><tr><th>Skenario</th>${db.map(d=>'<th><a href="db-'+d.n+'.json">'+(d.n ? 'Setelah '+d.n+' VU' : 'Sebelum tes')+'</a></th>').join('')}</tr></thead>${counts}</table>
<p>PERF-12 menyertakan pesan kontrol yang tetap belum dibaca. PERF-13 memeriksa status baca pada suara pemicu notifikasi, termasuk suara kontrol.</p></html>`;
fs.writeFileSync(path.join(folder,'index.html'), html);
if (stages.length === 3) {
    fs.writeFileSync(path.join(folder,'..','transactions.html'), html.replaceAll('href="', 'href="' + path.basename(folder) + '/'));
}
console.log(path.join(folder, 'index.html'));
if (!pass) process.exitCode = 1;
