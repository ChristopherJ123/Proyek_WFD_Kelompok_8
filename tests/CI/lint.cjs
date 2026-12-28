const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

process.chdir(path.resolve(__dirname, '../..'));
const out = 'reports/lint';
fs.mkdirSync(out, { recursive: true });
const checks = [];

function run(cmd, args, shell = false) {
    const r = spawnSync(cmd, args, { encoding: 'utf8', shell, maxBuffer: 32 * 1024 * 1024 });
    if (r.error) throw r.error;
    const log = [r.stdout, r.stderr].join('\n').trim();
    if (r.status === null) throw Error(log || r.signal);
    return { code: r.status, stdout: r.stdout, log };
}

async function check(name, scope, task) {
    try {
        const issues = await task();
        checks.push({ name, scope, status: issues.length ? 'FAIL' : 'PASS', issues });
    } catch (err) {
        checks.push({ name, scope, status: 'ERROR', issues: [err.message] });
    }
}

function batches(files, size, task) {
    if (!files.length) throw Error('Tidak ada berkas untuk diperiksa');
    const issues = [];
    for (let i = 0; i < files.length; i += size) {
        issues.push(...task(files.slice(i, i + size)));
    }
    return issues;
}

async function main() {
    const git = run('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard']);
    if (git.code) throw Error(git.log);
    const files = git.stdout.split('\0').filter(f => f && fs.existsSync(f));
    const php = files.filter(f => (f.endsWith('.php') && !f.endsWith('.blade.php')) || f === 'artisan');
    const scripts = files.filter(f => /\.(?:[cm]?js|ts)$/.test(f));
    await check('PHP syntax', php.length + ' berkas', () => {
        const ver = run('php', ['-r', 'echo PHP_VERSION_ID;']);
        if (ver.code) throw Error(ver.log);
        return batches(php, Number(ver.stdout) >= 80300 ? 40 : 1, group => {
            const r = run('php', ['-l', ...group.map(f => './'+f)]);
            if (r.code && !r.log.includes('Errors parsing')) throw Error(r.log);
            if (!r.code && (r.stdout.match(/No syntax errors detected/g) || []).length !== group.length)
                throw Error('Jumlah hasil php -l tidak sesuai');
            return r.code ? [r.log.split(/\r?\n/).filter(s => !s.startsWith('No syntax errors')).join('\n')] : [];
        });
    });
    await check('Laravel Pint', php.length + ' berkas', () => batches(php, 40, group => {
        const r = run('php', ['vendor/bin/pint', '--test', '--format=json', '-v', ...group.map(f=>'./'+f)]);
        if (![0,1].includes(r.code)) throw Error(r.log);
        const data = JSON.parse(r.stdout);
        if (r.code && !data.files.length) throw Error(r.log);
        return data.files.map(f => ({ file:path.relative('.', f.name).replaceAll('\\','/'), rules:f.appliedFixers }));
    }));
    await check('Composer', 'composer.json dan lock', () => {
        const r = run('composer', ['validate','--strict','--no-interaction'], process.platform === 'win32');
        if (![0,1,2].includes(r.code)) throw Error(r.log);
        return r.code ? [r.log] : [];
    });
    const lint = async targets => {
        if (!targets.length) throw Error('Tidak ada berkas untuk diperiksa');
        const { ESLint } = require('eslint');
        const engine = new ESLint({ overrideConfigFile:path.join(__dirname,'eslint.config.cjs'),
            fix:false, globInputPaths:false });
        const results = await engine.lintFiles(targets);
        if (results.length !== targets.length) throw Error('Jumlah berkas ESLint tidak sesuai');
        return results.flatMap(r => r.messages.map(m => ({
            file:path.relative('.',r.filePath).replaceAll('\\','/'), line:m.line, column:m.column,
            rule:m.ruleId, message:m.message,
        })));
    };
    for (const [name, targets] of [
        ['ESLint JS', scripts.filter(f=>!f.endsWith('.ts'))],
        ['ESLint TS', scripts.filter(f=>f.endsWith('.ts'))],
    ]) await check(name, targets.length + ' berkas', () => lint(targets));
    await check('TypeScript', 'tests/UI/tsconfig.json', () => {
        const r = run(process.execPath, ['tests/UI/node_modules/typescript/bin/tsc','--noEmit','-p','tests/UI','--pretty','false']);
        if (r.code && !/error TS\d+/.test(r.log)) throw Error(r.log);
        return r.code ? [r.log] : [];
    });
    const yaml = files.filter(f=>/^\.github\/workflows\/[^/]+\.ya?ml$/.test(f));
    if (!yaml.length) checks.push({name:'actionlint',scope:'Belum ada workflow',status:'SKIP',issues:[]});
    else await check('actionlint', yaml.length + ' workflow', () => {
        const local = path.join(__dirname, 'tools', process.platform === 'win32' ? 'actionlint.exe' : 'actionlint');
        const r = run(fs.existsSync(local) ? local : 'actionlint', yaml);
        if (![0,1].includes(r.code)) throw Error(r.log);
        return r.code ? [r.log] : [];
    });
    const report = { generatedAt:new Date().toISOString(), checks };
    fs.writeFileSync(out+'/summary.json', JSON.stringify(report,null,2));
    fs.writeFileSync(out+'/index.html', require('./lint-html.cjs')(report));
    console.table(checks.map(({name,scope,status,issues})=>({name,scope,status,items:issues.length})));
    console.log(out+'/index.html');
    process.exitCode = checks.some(c=>c.status==='ERROR') ? 2 : Number(checks.some(c=>c.status==='FAIL'));
}

main().catch(err => { console.error(err); process.exitCode = 2; });
