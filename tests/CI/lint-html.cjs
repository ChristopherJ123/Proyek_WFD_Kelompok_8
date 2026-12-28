const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function describe(x) {
    if (typeof x === 'string') return esc(x);
    const location = [x.file,x.line,x.column].filter(Boolean).join(':');
    return '<code>'+esc(location)+'</code> — '+esc(x.rules?.join(', ') || [x.rule,x.message].filter(Boolean).join(' · '));
}
module.exports = ({generatedAt,checks}) => `<!doctype html><html lang="id"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>WHY? · Laporan lint</title>
<style>
body{max-width:980px;margin:auto;padding:4vw;font:16px/1.6 system-ui;color:#15304a}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:9px;border-bottom:1px solid #ccdbe5}
th{background:#edf3f6}.PASS{color:#076549}.FAIL,.ERROR{color:#ac3019}
summary{cursor:pointer;font-weight:700}details{margin:20px 0}li{padding:6px;overflow-wrap:anywhere;white-space:pre-wrap}
code{color:#134f81}
</style><small>WHY? · BAB 9 · MILESTONE 23</small><h1>Pemeriksaan kualitas kode</h1>
<p>Waktu UTC ${esc(generatedAt)} · <a href="summary.json">Unduh JSON</a></p>
<table><tr><th>Alat</th><th>Cakupan</th><th>Hasil</th></tr>
${checks.map(c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.scope)}</td><td class="${c.status}"><b>${c.status}</b></td></tr>`).join('')}</table>
<p>FAIL menunjukkan temuan. ERROR berarti pemeriksaan tidak dapat diselesaikan. SKIP berarti belum ada sasaran.
Pint menghitung berkas dengan pelanggaran format, sedangkan ESLint menghitung pesan. Temuan ini terpisah dari defect fungsional.</p>
${checks.filter(c=>c.issues.length).map(c=>`<details open><summary>${esc(c.name)} · ${c.issues.length} entri</summary><ol>${c.issues.map(x=>'<li>'+describe(x)+'</li>').join('')}</ol></details>`).join('')}
</html>`;
