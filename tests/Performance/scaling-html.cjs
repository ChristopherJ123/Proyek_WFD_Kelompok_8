const fmt = (n,digits=2) => n.toLocaleString('id-ID',{minimumFractionDigits:digits,maximumFractionDigits:digits});
const status = ok => ok ? '<b class="pass">Lulus</b>' : '<b class="fail">Gagal</b>';
const table = (head,rows) => `<div class="scroll"><table><thead><tr>${head.map(s=>'<th>'+s+'</th>').join('')}</tr></thead>
<tbody>${rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;

module.exports = ({rows,comparisons,run}) => `<article id="scaling">
<h2>Bab 7 · Distribusi beban pada satu mesin</h2>
<p><b>${rows.filter(r=>r.coordinated).length} dari 4 konfigurasi terkoordinasi</b> ·
${rows.filter(r=>r.pass).length} kasus lulus · ${rows.reduce((n,r)=>n+r.requests,0)} permintaan terukur ·
${rows.reduce((n,r)=>n+r.invalid,0)} cek gagal</p>
<p>Koordinator PowerShell memulai proses k6 dengan akun terpisah. Setiap pengukuran berlangsung 40 detik.
Keempat tahap berbagi empat worker PHP dan satu basis data uji. Login dan smoke dikecualikan.</p>
${table(['Kasus','Proses × VU','HTTP','RPS','p95 baca','p95 tulis','p95 semua','HTTP gagal','Cek gagal','Selisih mulai','Koordinasi','Hasil'],
rows.map(r=>[r.name,r.parts+' × '+r.target/r.parts,r.requests,fmt(r.rps),fmt(r.read95,0),fmt(r.write95,0),
fmt(r.overall95,0),r.errors,r.invalid,r.parts===1?'—':r.skew+' ms',status(r.coordinated),status(r.pass)]))}
<p>p95 dihitung dari seluruh sampel dalam milidetik. Target baca &lt; 1.000 ms, tulis &lt; 1.500 ms,
kegagalan HTTP &lt; 1%, seluruh cek lulus dan sembilan tindakan terwakili. Koordinasi memeriksa alokasi VU,
selisih mulai maksimal 500 ms antarproses dan maksimal satu detik dari jadwal.</p>
<h3>Perubahan dari satu ke dua proses k6</h3>
<p>p95 gabungan dalam milidetik. Hijau menunjukkan satu proses, biru menunjukkan dua proses.</p>
${rows.map(r=>`<div style="display:grid;grid-template-columns:115px 1fr 95px;align-items:center;margin:5px 0">
<strong>${r.name}</strong><div style="background:#edf3f6">
<div style="height:14px;width:${r.overall95*100/Math.max(...rows.map(v=>v.overall95))}%;background:${r.parts===1?'#087268':'#295d9d'}"></div>
</div><span style="text-align:right">${fmt(r.overall95,0)} ms</span></div>`).join('')}
${comparisons.map(c=>`<p><b>${c.target} VU</b> · Perubahan RPS ${fmt(c.rpsChangePct)}% dan p95 gabungan ${fmt(c.p95ChangePct)}%.</p>`).join('')}
<p>RPS menghitung permintaan yang dimulai selama 40 detik termasuk yang selesai saat masa tenggang.
Setiap konfigurasi dijalankan satu kali secara berurutan. Perbedaan dapat dipengaruhi cache, perubahan data dan pemakaian mesin bersama.</p>
<h3>Distribusi dan sumber daya</h3>
${table(['Kasus','Proses','VU aktif','Permintaan','RPS','CPU rata-rata','CPU puncak','MiB puncak'],
rows.flatMap(r=>[...r.workers,{key:'Server',...r.server}].map(w=>[r.name,w.key,w.actors??'—',w.requests??'—',w.rps?fmt(w.rps):'—',
fmt(w.meanCPU)+'%',fmt(w.peakCPU)+'%',fmt(w.peakMiB,1)])))}
<p>CPU dinormalisasi terhadap ${rows[0].cores} prosesor logis. Memori memakai working set.
Server mencakup Nginx, PHP dan MySQL. Sampel sekitar satu detik tidak menangkap semua lonjakan.
Pengukuran lokal belum dapat memastikan letak hambatan atau kapasitas lintas mesin.</p>
<small>ID eksekusi <code>${run}</code></small></article>`;
