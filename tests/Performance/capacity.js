import http from 'k6/http';
import exec from 'k6/execution';
import { check, sleep } from 'k6';
import { Trend, Rate, Gauge } from 'k6/metrics';

const base = 'http://127.0.0.1:8792';
const smoke = __ENV.MODE === 'smoke';
const little = __ENV.MODE === 'little';
const scaling = __ENV.MODE === 'scaling';
const offset = scaling ? Number(__ENV.OFFSET) : 0;
const count = scaling ? Number(__ENV.COUNT) : smoke ? 1 : little ? 10 : 50;
const phases = JSON.parse(open(little ? './little.json' : __ENV.MODE === 'endurance' ? './endurance.json' : './capacity.json'));
const stages = phases.flatMap(([, target, seconds]) => [
    { duration: '0s', target }, { duration: seconds + 's', target },
]);
const start = new Gauge('capacity_start');
const latency = new Trend('capacity_ms', true);
const errors = new Rate('capacity_errors');
export const options = {
    scenarios: { capacity: scaling ? {
        executor: 'constant-vus', vus: count, duration: __ENV.SECONDS_RUN + 's', gracefulStop: '15s',
    } : smoke ? { executor: 'shared-iterations', vus: 1, iterations: 20 } : {
        executor: 'ramping-vus', startVUs: phases[0][1], stages, gracefulRampDown: '15s', gracefulStop: '15s',
    } },
    setupTimeout: '180s', maxRedirects: 0,
    thresholds: {
        capacity_errors: [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '15s' }],
        checks: ['rate==1'],
    },
};

export function setup() {
    const accounts = [];
    for (let i = offset; i < offset + count; i++) {
        http.cookieJar().clear(base + '/');
        const form = http.get(base + '/login');
        if (form.headers['X-Performance-Run'] !== __ENV.RUN_ID) throw Error('Wrong test server');
        const login = http.post(base + '/login', {
            _token: form.html().find('input[name=_token]').attr('value'),
            'username-email': 'member' + i, password: 'password',
        });
        if (login.status !== 302 || login.headers.Location !== base + '/dashboard') throw Error('Login failed ' + i);
        accounts.push({ session: login.cookies.why_perf[0].value,
            csrf: decodeURIComponent(login.cookies['XSRF-TOKEN'][0].value) });
    }
    if (scaling) {
        const wait = Number(__ENV.START_MS) - Date.now();
        if (wait < 0) throw Error('Missed synchronized start');
        sleep(wait / 1000);
    }
    return accounts;
}

// One action per iteration. Spread the writes across each block of 20 starts.
const mix = ['home','post','explore','vote','post','search','home','comment','post','explore',
    'notifications','post','home','message','search','explore','vote','post','topic','home'];

export default function (accounts) {
    const n = exec.scenario.iterationInTest;
    const member = offset + __VU - 1;
    const account = accounts[__VU - 1];
    const op = mix[(n + (offset ? 10 : 0)) % mix.length];
    const post = 51 + (Math.floor(n / mix.length) % 50);
    const detail = '/topics/Forum' + ((post - 1) % 50) + '/posts/' + post;
    const peer = '/messages/member' + (member + 50);
    let path, body = null, expected = 200, valid;
    const headers = {};
    switch (op) {
        case 'home':
            path = '/dashboard';
            valid = r => r.body.includes('y/Forum' + member + '<') && r.body.includes('Perf article');
            break;
        case 'explore':
            path = '/explore';
            valid = r => r.body.includes('Perf article') && r.body.includes('id="posts"');
            break;
        case 'post':
            path = detail;
            valid = r => r.body.includes('Discussion body ' + (post - 1));
            break;
        case 'search':
            path = '/explore?search=Perf%20article%201&sort_by=Date';
            valid = r => r.body.includes('Perf article 1') && r.body.includes('id="posts"');
            break;
        case 'vote':
            path = '/posts/' + post + '/vote';
            body = { is_upvote: '1' };
            headers.Accept = 'application/json';
            headers['X-Requested-With'] = 'XMLHttpRequest';
            valid = r => Number.isInteger(r.json('upvote_count'));
            break;
        case 'comment':
            path = detail + '/comments';
            body = { message: 'Capacity comment ' + n };
            expected = 302;
            valid = r => r.headers.Location?.startsWith(base + path + '/');
            break;
        case 'message':
            path = peer;
            body = { message: 'Capacity message ' + n };
            expected = 302;
            valid = r => r.headers.Location === base + peer;
            break;
        case 'notifications':
            path = '/notifications';
            valid = r => r.body.includes('Your Notifications');
            break;
        case 'topic':
            path = '/topics/Forum' + member;
            valid = r => r.body.includes('y/Forum' + member + '<');
            break;
    }
    if (body) headers['X-XSRF-TOKEN'] = account.csrf;
    if (exec.scenario.iterationInTest === 0) start.add(exec.scenario.startTime);
    const elapsed = Date.now() - exec.scenario.startTime;
    const res = http.request(body ? 'POST' : 'GET', base + path, body, {
        cookies: { why_perf: account.session }, headers, tags: { name: op }, timeout: '12s',
    });
    const interval = little ? { begin: String(elapsed), end: String(Date.now() - exec.scenario.startTime) } : {};
    const statusOK = res.status === expected;
    const ok = check(res, { [op]: r => statusOK && r.headers['X-Performance-Run'] === __ENV.RUN_ID
        && (body || r.body.includes('/logout"')) && valid(r) });
    errors.add(!ok);
    latency.add(res.timings.duration, {
        ...interval,
        op, kind: body ? 'write' : 'read', ok: String(ok), httpOK: String(statusOK),
        second: String(Math.floor(elapsed / 1000)), actor: String(member + 1),
    });
    if (!ok && n < 100) console.error(op + ' status ' + res.status);
    if (!smoke) sleep(1);
}
