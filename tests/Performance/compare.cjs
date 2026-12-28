// Explicit run IDs prevent mixing previous and current measurements.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../reports/performance');
const ids = process.argv.slice(2);
const sizes = ['small','medium','large'];
if (ids.length !== sizes.length || ids.some(id => !/^[a-f0-9]{32}$/.test(id))) {
    throw Error('Usage: node tests/Performance/compare.cjs SMALL_ID MEDIUM_ID LARGE_ID');
}
const policies = ids.map(id => fs.existsSync(path.join(root, id, 'statistics.tsv')));
if (new Set(policies).size !== 1) throw Error('Use the same statistics policy for all three runs');
const runs = ids.map((id, i) => {
    const result = JSON.parse(fs.readFileSync(path.join(root, id, 'summary.json')));
    if (result.size !== sizes[i] || result.summary.length !== 3) throw Error('Wrong dataset order');
    return result;
});
const labels = ['Home', 'Popular', 'Explore acak', 'Explore tanggal', 'Pencarian cocok',
    'Pencarian kosong', '2 komentar', '40 komentar'];
const groups = ['Kecil', 'Sedang', 'Besar'];
const count = rows => rows.reduce((n, r) => n + r.count, 0);
const all = runs.flatMap(run => run.summary.flatMap(stage => stage.rows));
const grid = runs[0].summary[0].rows.map(({key}, i) => {
    const cells = runs.map(run => run.summary.map(stage => {
        const row = stage.rows[i];
        if (row.key !== key || row.count < 1 || !Number.isFinite(row.ms)) throw Error('Missing samples');
        return `<td class="${row.pass ? 'good' : 'bad'}">${row.pass ? '' : '× '}${Math.round(row.ms)}<small>n=${row.count}</small></td>`;
    }).join('')).join('');
    return `<tr><th>PERF-${key.slice(0,2)}<br>${labels[i]}</th>${cells}</tr>`;
}).join('');
const html = `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>WHY? · Beban dan volume</title><style>
body{max-width:1100px;margin:4% auto;padding:0 4%;color:#15364c;font:16px/1.5 system-ui}
table{width:100%;border-collapse:collapse}section{overflow:auto}th,td{padding:10px;white-space:nowrap;text-align:right;border:2px solid white}
th{background:#e4edf3}tr>th:first-child{text-align:left}thead th{text-align:center;background:#163752;color:white}
a{color:inherit}small{display:block;font-size:12px;color:#42566c}
.good{background:#e2f6ef}.bad{background:#ffe4d9;color:#982510;font-weight:bold}
</style><small>WHY? / STQA / MILESTONE 17</small><h1>Waktu respons p95 dalam milidetik</h1>
<p><b>${all.filter(r => r.pass).length} dari ${all.length} kombinasi lulus</b> · ${count(all)} permintaan baca · 4 worker PHP</p>
<p>Statistik MySQL setelah pengisian data · ${policies[0] ? 'ANALYZE TABLE' : 'bawaan MySQL'}</p>
<p>Bandingkan kolom dengan jumlah pengguna virtual (VU) yang sama. Klik ukuran data untuk membuka laporan tiap eksekusi.</p>
<section><table><thead><tr><th rowspan="2">Variasi</th>
${ids.map((id,i)=>'<th colspan="3"><a href="'+id+'/index.html">'+groups[i]+'</a></th>').join('')}</tr>
<tr>${'<th>1 VU</th><th>5 VU</th><th>10 VU</th>'.repeat(3)}</tr></thead><tbody>${grid}</tbody></table></section>
<p>× berarti gagal. Syarat lulus mencakup p95 di bawah 1.000 ms sebelum pembulatan, kurang dari 1% kegagalan HTTP dan 100% cek isi lulus.</p>
<p>n adalah jumlah sampel. Tahap 1 VU berlangsung 30 detik, tahap 5 dan 10 VU masing-masing 45 detik. Sampel kecil membatasi ketelitian p95. Login dan smoke tidak dihitung.</p></html>`;
fs.writeFileSync(path.join(root, 'comparison.html'), html);
console.log(JSON.stringify({requests: count(all), passed: all.filter(r => r.pass).length,
    checksFailed: runs.flatMap(r => r.summary).reduce((n,s) => n + s.checks.fails, 0),
    maxHttpErrorRate: Math.max(...all.map(r => r.errorRate))}));
