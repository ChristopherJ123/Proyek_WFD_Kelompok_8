const fs = require('node:fs');
const path = require('node:path');

module.exports = function mixedMetrics(dir, plan) {
    const read = file => fs.readFileSync(path.join(dir, file), 'utf8');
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
    if (Math.max(...points.map(p=>p.t)) < time-4 || stages.reduce((n,r)=>n+r.requests,0) !== points.length) {
        throw Error('Incomplete test or unassigned requests');
    }
    return { stages, measure, points };
};
