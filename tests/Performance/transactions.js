import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';

const base = 'http://127.0.0.1:8792';
const vus = Number(__ENV.USERS);
const plan = JSON.parse(open('./.runtime/' + __ENV.RUN_ID + '/plan.json'));
const stage = plan.stages[vus];
const limits = { checks: ['rate==1'] };
const metrics = {};
for (const key of ['09_write', '10_write', '11_write', '12_write', '12_read', '13_read', '13_write']) {
    const name = 'perf_' + key;
    const threshold = key.endsWith('write') ? 1500 : 1000;
    limits[name] = ['p(95)<' + threshold];
    limits[name + '_errors'] = ['rate<0.01'];
    limits[name + '_requests'] = ['count>0'];
    metrics[key] = { time: new Trend(name, true), errors: new Rate(name + '_errors'),
        count: new Counter(name + '_requests') };
}

export const options = {
    scenarios: { transactions: { executor: 'per-vu-iterations', vus, iterations: plan.rounds, maxDuration: '3m' } },
    maxRedirects: 0, setupTimeout: '2m', thresholds: limits,
    summaryTrendStats: ['avg', 'med', 'p(95)', 'max'],
};

function login(name) {
    http.cookieJar().clear(base + '/');
    const form = http.get(base + '/login');
    if (form.headers['X-Performance-Run'] !== __ENV.RUN_ID) throw Error('Wrong test instance');
    const res = http.post(base + '/login', {
        _token: form.html().find('input[name=_token]').attr('value'),
        'username-email': name, password: 'password',
    });
    if (res.status !== 302 || res.headers.Location !== base + '/dashboard') throw Error('Login failed: ' + name);
    return { name, session: res.cookies.why_perf[0].value, csrf: decodeURIComponent(res.cookies['XSRF-TOKEN'][0].value) };
}

export function setup() {
    return stage.users.map((_, i) => ({
        actor: login('sender' + vus + 'x' + (i + 1)), peer: login('peer' + vus + 'x' + (i + 1)),
    }));
}

function request(user, key, label, path, body, status, validate) {
    // A single VU switches between sender and recipient. Never reuse the other party's cookies.
    http.cookieJar().clear(base + '/');
    const headers = { 'X-XSRF-TOKEN': user.csrf };
    if (key === '09_write' || key === '10_write') {
        headers.Accept = 'application/json';
        headers['X-Requested-With'] = 'XMLHttpRequest';
    }
    const res = http.request(body ? 'POST' : 'GET', base + path, body, {
        cookies: { why_perf: user.session }, headers,
        tags: { name: label }, timeout: '12s',
    });
    const metric = metrics[key];
    metric.time.add(res.timings.duration);
    metric.errors.add(res.status !== status);
    metric.count.add(1);
    const ok = check(res, { [label]: r => r.status === status
        && r.headers['X-Performance-Run'] === __ENV.RUN_ID && validate(r) });
    if (!ok) console.error(label + ' VU=' + __VU + ' round=' + __ITER + ' status=' + res.status);
    return res;
}

export default function (sessions) {
    const { actor, peer } = sessions[__VU - 1];
    const ref = vus + '-' + __VU + '-' + __ITER;
    const post = stage.posts[__ITER];
    const forum = '/topics/Forum' + vus + '/posts/';
    const alert = stage.users[__VU - 1].alerts[__ITER];

    for (const up of [1, 0]) {
        request(actor, '09_write', up ? 'Upvote' : 'Switch to downvote', '/posts/' + post + '/vote',
            { is_upvote: String(up) }, 200, r => r.json(up ? 'upvote_count' : 'downvote_count') >= 1);
    }
    const joined = __ITER % 2 === 0;
    request(actor, '10_write', joined ? 'Follow' : 'Unfollow', '/topics/' + stage.topic + '/follow',
        { toggle: '1' }, 200, r => r.json('is_following') === joined);
    const comments = forum + post + '/comments';
    request(actor, '11_write', 'Publish comment', comments, { message: 'Comment ' + ref }, 302,
        r => r.headers.Location.startsWith(base + comments + '/') && /\/\d+$/.test(r.headers.Location));

    const message = 'Message ' + ref;
    request(actor, '12_write', 'Send message', '/messages/' + peer.name, { message }, 302,
        r => r.headers.Location === base + '/messages/' + peer.name);
    request(peer, '12_read', 'Open conversation', '/messages/' + actor.name, null, 200,
        r => r.body.includes(message) && !r.body.includes('Private '));

    const path = '/notifications/redirect/upvote/' + alert.vote;
    const unread = request(actor, '13_read', 'List unread', '/notifications', null, 200,
        r => r.body.includes('Notice ' + ref) && r.body.includes(path + '"'));
    // Only follow a link actually offered to this account.
    if (unread.body?.includes(path + '"')) {
        request(actor, '13_write', 'Mark notification read', path, null, 302,
            r => r.headers.Location === base + forum + alert.post);
    }
    request(actor, '13_read', 'Verify unread list', '/notifications', null, 200,
        r => !r.body.includes(path + '"') && r.body.includes('Notice ' + vus + '-' + __VU + '-' + plan.rounds));
    sleep(1);
}

export function handleSummary(data) {
    const rows = Object.keys(metrics).map(key => {
        const name = 'perf_' + key;
        const expected = vus * plan.rounds * (['09_write','13_read'].includes(key) ? 2 : 1);
        const count = data.metrics[name + '_requests']?.values.count || 0;
        const ms = data.metrics[name]?.values['p(95)'];
        const errors = data.metrics[name + '_errors']?.values.rate;
        return { key, count, expected, ms, errors, pass: count === expected && errors < 0.01
            && ms < (key.endsWith('write') ? 1500 : 1000) };
    });
    return { [__ENV.OUTPUT]: JSON.stringify({ vus, rows, data }, null, 2),
        stdout: JSON.stringify({ vus, checks: data.metrics.checks?.values,
            p95: rows.map(r => [r.key, Math.round(r.ms), r.pass]) }) + '\n' };
}
