const fs = require('node:fs');
const path = require('node:path');

module.exports = function finalReport(root) {
    const read = file => {
        const p = path.join(root,file);
        return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p,'utf8')) : null;
    };
    const history = require('./performance-history.json').map(item => ({
        ...item, available:item.runs.filter(id=>fs.existsSync(path.join(root,id,'index.html'))),
    }));
    const endurance = read('endurance.json') || read('b29d7937b3684ca29f396ffef7b6b8bd/summary.json');
    const little = read('little.json');
    const scaling = read('scaling.json');
    const result = { history, endurance, little, scaling };
    const additions = [
        scaling ? require('./scaling-html.cjs')(scaling) : '',
        little ? `<article id="little"><h2>Bab 6 · Little’s Law</h2>
<p>Perbandingan rata-rata permintaan aktif dengan XW dan jumlah pengguna dengan X(W + 1).
Batas deviasi 5% untuk setiap estimasi.</p>
${little.rows.map(r=>`<p><b>${r.name} · ${r.target} VU · ${r.pass?'Lulus':'Gagal'}</b>
 · Deviasi permintaan aktif ${r.errorL.toLocaleString('id-ID')}% · Deviasi VU ${r.errorN.toLocaleString('id-ID')}%</p>`).join('')}
<a href="little.html">Laporan Little’s Law</a></article>` : '',
    ].join('');
    const html = require('./performance-html.cjs')(endurance,history,'',additions,
        17 + Number(!!endurance) + (little?.rows.length || 0) + (scaling?.rows.length || 0));
    fs.writeFileSync(path.join(root,'final.json'),JSON.stringify(result,null,2));
    fs.writeFileSync(path.join(root,'final.html'),html);
};
