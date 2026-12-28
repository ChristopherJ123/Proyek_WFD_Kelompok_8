const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(process.argv[2]);
const root = path.dirname(dir);
const run = path.basename(dir);
if (!/^[a-f0-9]{32}$/.test(run)) throw Error('Expected a performance run ID');
const plan = require('./endurance.json');
const { stages, measure } = require('./mixed-metrics.cjs')(dir, plan);
const [before, early, , late, after] = stages;
const soak = measure('endurance', 5, early.from, after.from - early.from);
const minutes = Array.from({ length: 15 }, (_, i) => measure(i+1, 5, early.from+i*60, 60));

function compare(start, end) {
    const change = key => 100 * (end[key] / start[key] - 1);
    return {
        from: start.name, to: end.name,
        latencyChangePct: change('overall95'), rateChangePct: change('rps'),
        memoryChangeMiB: end.peakMiB - start.peakMiB,
        pass: end.overall95 <= start.overall95 * 1.25 && end.rps >= start.rps * 0.8,
    };
}
const comparisons = [compare(early, late), compare(before, after)];
const pass = stages.every(row => row.pass && Object.keys(row.operations).length === 9)
    && comparisons.every(row => row.pass) && soak.pass;
const result = { run, tests: { 'PERF-18': pass }, soak, comparisons, stages, minutes };
const save = (file, obj) => fs.writeFileSync(file, JSON.stringify(obj, null, 2));
save(path.join(dir, 'summary.json'), result);

// Pin earlier evidence to the documented runs, even when local report aliases change.
const history = require('./performance-history.json').map(item => ({
    ...item,
    available: item.runs.filter(id => fs.existsSync(path.join(root, id, 'index.html'))),
}));
save(path.join(root, 'final.json'), { history, endurance: result });
const render = require('./performance-html.cjs');
fs.writeFileSync(path.join(dir, 'index.html'), render(result, history, '../'));
fs.writeFileSync(path.join(root, 'final.html'), render(result, history, ''));
console.log(JSON.stringify({ tests: result.tests, requests: soak.requests, comparisons }));
if (!pass) process.exitCode = 1;
