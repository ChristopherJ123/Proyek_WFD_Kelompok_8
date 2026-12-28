const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(process.argv[2]);
const root = path.dirname(dir);
const run = path.basename(dir);
const read = file => JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'));
if (!/^[a-f0-9]{32}$/.test(run) || new Set(read('workers.json')).size !== 4)
    throw Error('Invalid run directory or missing PHP workers');

function p95(data) {
    if (!data.length) throw Error('Missing latency samples');
    const a = data.map(p => p.value).sort((x,y)=>x-y);
    const k = (a.length - 1)*0.95, i = Math.floor(k);
    return a[i] + (a[Math.ceil(k)] - a[i])*(k-i);
}
function analyze([name, target, parts]) {
    const {start,seconds,cores,samples} = read(name+'/resources.json');
    const points = [];
    function resources(group) {
        const rows = samples.filter(s => s.group === group);
        if (rows.length < seconds*0.8) throw Error('Missing samples '+name+' '+group);
        return { meanCPU: rows.reduce((n,s)=>n+s.cpu,0)/rows.length,
            peakCPU: Math.max(...rows.map(s=>s.cpu)), peakMiB: Math.max(...rows.map(s=>s.mib)) };
    }
    const size = target/parts;
    const workers = Array.from({length:parts}, (_,i) => {
        const key = 'worker-'+i;
        const file = name+'/'+key;
        const rows = [];
        let epoch;
        for (const line of fs.readFileSync(path.join(dir,file+'.jsonl'),'utf8').split(/\r?\n/)) {
            if (!line.includes('capacity_')) continue;
            const {metric,data,type} = JSON.parse(line);
            if (type !== 'Point') continue;
            if (metric === 'capacity_start') epoch = data.value;
            if (metric === 'capacity_ms') rows.push(data);
        }
        const {checks,iterations} = read(file+'.json').metrics;
        if (!epoch || rows.length !== checks.passes + checks.fails || rows.length !== iterations.count ||
            Math.max(...rows.map(p=>Number(p.tags.second))) < seconds-5)
            throw Error('Incomplete execution '+file);
        const actors = new Set(rows.map(p=>Number(p.tags.actor)));
        const assigned = actors.size === size && [...actors].every(n => n>i*size && n<=(i+1)*size);
        points.push(...rows);
        return { key, epoch, assigned, actors:actors.size, offset:i*size, requests:rows.length,
            rps:rows.length/seconds, errors:checks.fails, ...resources(key) };
    });
    const epochs = workers.map(w=>w.epoch);
    const skew = Math.max(...epochs)-Math.min(...epochs);
    const read95 = p95(points.filter(p=>p.tags.kind==='read'));
    const write95 = p95(points.filter(p=>p.tags.kind==='write'));
    const invalid = points.filter(p=>p.tags.ok!=='true').length;
    const errors = points.filter(p=>p.tags.httpOK!=='true').length;
    const operations = {};
    for (const p of points) operations[p.tags.op] = (operations[p.tags.op]||0)+1;
    const coordinated = skew <= 500 && workers.every(w=>w.assigned && Math.abs(w.epoch-start)<=1000);
    const pass = coordinated && !invalid && errors/points.length<0.01 && Object.keys(operations).length===9
        && read95<1000 && write95<1500;
    return { name,target,parts,start,seconds,cores,workers,server:resources('server'),skew,coordinated,
        operations,requests:points.length,rps:points.length/seconds,read95,write95,overall95:p95(points),
        invalid,errors,pass };
}
const rows = require('./scaling.json').map(analyze);
const comparisons = [0,2].map(i => {
    const a = rows[i], b = rows[i+1];
    return { target:a.target, rpsChangePct:100*(b.rps/a.rps-1), p95ChangePct:100*(b.overall95/a.overall95-1) };
});
const result = { run,rows,comparisons };
const html = require('./scaling-html.cjs')(result);
for (const [file,content] of [['html','<!doctype html><html lang="id"><meta charset="utf-8"><title>WHY? · Milestone 22</title><style>body{font:16px/1.6 system-ui;max-width:1150px;margin:auto;color:#17354a;padding:3%}table{width:100%;border-collapse:collapse}td,th{padding:8px;text-align:right;border-bottom:1px solid #ddd}th{background:#edf3f6}.scroll{overflow:auto}.pass{color:#00694e}.fail{color:#b02a19}</style>'+html+'</html>'],['json',JSON.stringify(result,null,2)]]) {
    fs.writeFileSync(path.join(dir,file==='html'?'index.html':'summary.json'),content);
    fs.writeFileSync(path.join(root,'scaling.'+file),content);
}
require('./final-report.cjs')(root);
console.table(rows.map(({name,requests,rps,read95,write95,skew,invalid,pass}) =>
    ({name,requests,rps,read95,write95,skew,invalid,pass})));
if (!rows.every(r=>r.pass)) process.exitCode = 1;
