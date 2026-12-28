const fmt = (n, digits=0) => n == null ? '–' : n.toLocaleString('id-ID', {
    minimumFractionDigits: digits, maximumFractionDigits: digits,
});
const names = { before:'Acuan awal', early:'Menit 1–5', middle:'Menit 6–10',
    late:'Menit 11–15', after:'Acuan akhir', endurance:'15 menit' };
const status = pass => pass ? '<b class="pass">Lulus</b>' : '<b class="fail">Gagal</b>';
const table = rows => `<div class="scroll"><table><thead><tr>
<th>Interval</th><th>VU</th><th>Permintaan</th><th>p95 baca</th><th>p95 tulis</th>
<th>p95 semua</th><th>Sukses/dtk</th><th>HTTP gagal</th><th>Cek gagal</th>
<th>CPU</th><th>MiB</th><th>Ambang dasar</th></tr></thead>
<tbody>${rows.map(r => `<tr><td>${names[r.name] || 'Menit '+r.name}</td>
<td>${r.actors}</td><td>${fmt(r.requests)}</td><td>${fmt(r.read95)}</td><td>${fmt(r.write95)}</td>
<td>${fmt(r.overall95)}</td><td>${fmt(r.rps,2)}</td><td>${r.errors}</td><td>${r.invalid}</td>
<td>${fmt(r.cpu,1)}%</td><td>${fmt(r.peakMiB)}</td><td>${status(r.pass)}</td></tr>`).join('')}</tbody></table></div>`;

module.exports = (endurance, history, prefix, additions = '', count = 18) => {
    const {run, tests, soak, stages, minutes, comparisons} = endurance || {};
    const files = prefix + run + '/';
    const max = Math.max(...(minutes || []).map(m => m.overall95), 1);
    return `<!doctype html><html lang="id"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>WHY? · Laporan akhir kinerja HTTP</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:1180px;padding:3vw;font:16px/1.55 system-ui;color:#17354a;background:#f4f7fa}
header,article{background:white;padding:clamp(16px,3vw,36px);margin-bottom:20px;border-radius:14px}
header{border-top:6px solid #09766c}h1,h2{line-height:1.2;margin:10px 0}h3{margin-bottom:0}
small,summary,a{color:#145873}summary{cursor:pointer;font-weight:bold}
.pass{color:#00694e}.fail{color:#b02a19}.scroll{overflow:auto}
table{border-collapse:collapse;width:100%;font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}
th,td{padding:9px 6px;text-align:right;border-bottom:1px solid #e0e6ed}th:first-child,td:first-child{text-align:left}
th{background:#edf3f6}.chart{display:flex;min-width:620px;gap:6px}
.chart div{flex:1;text-align:center;font-size:13px;align-self:end}.chart i{background:#137d76;display:block;margin:4px auto;width:76%;border-radius:5px 5px 0 0}
code{overflow-wrap:anywhere}p{max-width:90ch}
@media print{body{padding:0;background:white}article{padding:8px}table{font-size:10px}th,td{padding:4px}.chart,table{break-inside:avoid}}
</style><header><small>WHY? &nbsp; / &nbsp; STQA &nbsp; / &nbsp; GRAFANA k6</small>
<h1>Laporan akhir kinerja HTTP</h1>
<p>${count} skenario · Bab 6 Performance Testing Fundamentals · Bab 7 Advanced Performance Testing</p>
<a href="#riwayat">Hasil PERF-01–17</a> · <a href="${prefix}final.json">JSON gabungan</a>
</header>${additions}
${endurance ? `<article>
<h2>PERF-18 &nbsp; ${status(tests['PERF-18'])}</h2>
<p>${fmt(soak.requests)} permintaan dalam 15 menit pada 5 VU. Sebanyak ${fmt(soak.successful)} respons valid,
${soak.errors} status HTTP di luar ekspektasi dan ${soak.invalid} cek gagal.</p>
<a href="${files}summary.json">JSON PERF-18</a>
<h2>Ketahanan pada beban campuran</h2>
<p>Empat worker PHP, Nginx, MySQL lokal dan data sedang. Sembilan tindakan dengan jeda satu detik.
Acuan awal dan akhir masing-masing 45 detik menggunakan sesi yang sama. Login dan smoke diukur terpisah.</p>
${table(stages)}
<p>Durasi p95 dalam milidetik. CPU menunjukkan rata-rata terhadap seluruh prosesor logis dan MiB menunjukkan puncak jumlah working set server. Setiap interval harus melibatkan 5 VU, mencakup sembilan tindakan, memiliki p95 baca di bawah 1.000 ms dan tulis di bawah 1.500 ms, kesalahan HTTP di bawah 1% dan semua cek lulus.</p>
<h3>Perubahan antarinterval</h3>
${comparisons.map(c => `<p>${names[c.from]} → ${names[c.to]} · ${status(c.pass)}<br>
Perubahan p95 gabungan ${fmt(c.latencyChangePct,1)}%, laju sukses ${fmt(c.rateChangePct,1)}% dan puncak memori ${fmt(c.memoryChangeMiB,1)} MiB.</p>`).join('')}
<p>Target praktikum membatasi kenaikan p95 gabungan hingga 25% dan penurunan laju sukses hingga 20%. Perubahan memori bersifat deskriptif. Pengamatan 15 menit belum cukup untuk memastikan ada atau tidaknya kebocoran memori.</p>
<h3>p95 gabungan per menit (ms)</h3>
<div class="scroll"><div class="chart">${minutes.map(m => `<div>${fmt(m.overall95)}<i style="height:${Math.round(130*m.overall95/max)}px"></i>${m.name}</div>`).join('')}</div></div>
<details><summary>Rincian per menit untuk diagnosis</summary>${table(minutes)}</details>
<p>Penilaian menggunakan ketiga interval lima menit, gabungan 15 menit dan kedua acuan. Grafik per menit membantu menemukan perubahan singkat.</p>
<small>ID eksekusi <code>${run}</code> · <a href="${files}resources.json">Sampel server</a> · <a href="${files}k6.json">Metrik k6 termasuk login</a></small>
</article>` : '<p>Data lokal PERF-18 belum tersedia.</p>'}
<article id="riwayat"><h2>Hasil historis Milestone 16–19</h2>
<p>Ringkasan dari eksekusi yang tercatat di MILESTONES.md. Hanya PERF-18 yang dijalankan pada Milestone 20. Pengulangan acuan tidak menambah jumlah skenario unik.</p>
${history.map(h => `<h3>Bab ${h.chapter} · ${h.ids} · ${h.title}</h3><p>${h.finding}</p>
${h.available.map(id => `<a href="${prefix}${id}/index.html">${h.runs.length === 1 ? 'Laporan' : ['Kecil','Sedang','Besar'][h.runs.indexOf(id)]}</a>`).join(' · ')}`).join('')}
<p>Hasil berlaku untuk lingkungan uji lokal. Beban 11–19 VU belum diuji. Kapasitas maksimum produksi belum diketahui.</p>
</article></html>`;
};
