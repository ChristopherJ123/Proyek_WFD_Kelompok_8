import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';

const base = 'http://127.0.0.1:8792';
const vus = Number(__ENV.USERS);
const smoke = __ENV.MODE === 'smoke';
const variants = [
    ['04_home', '/dashboard'],
    ['05_genre', '/popular'],
    ['06_random', '/explore'],
    ['06_date', '/explore?sort_by=Date&order_by=desc'],
    ['07_hit', '/explore?search=Perf%20article%201'],
    ['07_empty', '/explore?search=absent1700'],
    ['08_short', '/topics/Forum0/posts/1'],
    ['08_long', '/topics/Forum1/posts/2'],
];

const thresholds = { checks: ['rate==1'] };
const cases = variants.map(([key, url]) => {
    const name = 'perf_' + key;
    thresholds[name + '_samples'] = ['count>0'];
    thresholds[name + '_errors'] = ['rate<0.01'];
    thresholds[name + '_valid'] = ['rate==1'];
    if (!smoke) thresholds[name + '_ms'] = ['p(95)<1000'];
    return { key, url, name, duration: new Trend(name + '_ms', true),
        count: new Counter(name + '_samples'), errors: new Rate(name + '_errors'),
        valid: new Rate(name + '_valid') };
});

export const options = {
    vus, ...(smoke ? { iterations: cases.length } : { duration: vus === 1 ? '30s' : '45s' }),
    maxRedirects: 0, setupTimeout: '90s', thresholds,
    summaryTrendStats: ['avg', 'med', 'p(95)', 'max'],
};

// Authenticate before starting the timed stage. Each VU receives its own session.
export function setup() {
    const sessions = [];
    for (let i = 0; i < vus; i++) {
        http.cookieJar().clear(base + '/');
        const form = http.get(base + '/login');
        if (form.headers['X-Performance-Run'] !== __ENV.RUN_ID) throw Error('Wrong server');
        const res = http.post(base + '/login', {
            _token: form.html().find('input[name=_token]').attr('value'),
            'username-email': 'member' + i, password: 'password',
        });
        if (res.status !== 302 || res.headers.Location !== base + '/dashboard' || !res.cookies.why_perf) {
            throw Error('Login failed for member' + i);
        }
        sessions.push(res.cookies.why_perf[0].value);
    }
    return sessions;
}

function matches(res, key, member) {
    if (res.status !== 200 || res.headers['X-Performance-Run'] !== __ENV.RUN_ID || !res.body.includes('/logout"')) return false;
    if (key.startsWith('08')) {
        const index = key === '08_short' ? 0 : 1;
        return res.body.includes('Discussion body ' + index)
            && (res.body.match(/Perf comment \d+-\d+/g) || []).length === (index ? 40 : 2);
    }
    const list = res.html().find('#posts');
    const links = list.find('a.line-clamp-2');
    if (key === '07_empty') return list.size() === 1 && links.size() === 0;
    if (links.size() !== 20) return false;
    const entries = Array.from({ length: 20 }, (_, i) => links.eq(i));
    const hrefs = entries.map(link => link.attr('href'));
    const topics = hrefs.map(href => Number(href.match(/\/Forum(\d+)\/posts\//)?.[1]));
    switch (key) {
        case '04_home': return topics.every(topic => topic === member);
        case '05_genre': return topics.every(topic => topic % 2 === member % 2);
        case '06_random': return new Set(hrefs).size === 20;
        case '06_date': return entries.every((link, i) => link.text().trim() === 'Perf article ' + i);
        case '07_hit': return entries.every(link => link.text().trim().startsWith('Perf article 1'));
        default: return false;
    }
}

export default function (sessions) {
    const member = __VU - 1;
    const item = cases[(__ITER + member) % cases.length];
    const res = http.get(base + item.url, {
        cookies: { why_perf: sessions[member] }, tags: { name: item.name }, timeout: '12s',
    });
    item.count.add(1);
    item.duration.add(res.timings.duration);
    item.errors.add(res.status !== 200);
    const ok = check(res, { [item.name]: r => matches(r, item.key, member) });
    item.valid.add(ok);
    if (!ok && __ITER < 8) console.error(item.name + ' status=' + res.status + ' member=' + member);
    if (!smoke) sleep(1);
}

export function handleSummary(data) {
    const rows = cases.map(({name, key}) => {
        const metric = suffix => data.metrics[name + '_' + suffix]?.values;
        const ms = metric('ms')?.['p(95)'];
        const count = metric('samples')?.count || 0;
        const errorRate = metric('errors')?.rate;
        const valid = metric('valid')?.rate;
        return { key, count, ms, errorRate, valid,
            pass: count > 0 && errorRate < 0.01 && valid === 1 && (smoke || ms < 1000) };
    });
    const result = { volume: __ENV.VOLUME, mode: __ENV.MODE, vus, rows, data };
    return { [__ENV.OUTPUT]: JSON.stringify(result, null, 2),
        stdout: __ENV.MODE + ': ' + rows.map(r => r.key + '=' + (r.pass ? 'OK' : 'FAIL')).join(' ') + '\n' };
}
