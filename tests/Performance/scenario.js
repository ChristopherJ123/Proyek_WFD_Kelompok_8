import http from 'k6/http';
import { check, fail, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const base = 'http://127.0.0.1:8792';
const id = __ENV.CASE_ID;
const smoke = __ENV.MODE === 'smoke';
const operation = new Trend('operation_ms', true);
export const options = {
    vus: 1,
    ...(smoke ? { iterations: 1 } : { duration: '30s' }),
    maxRedirects: 0,
    summaryTrendStats: ['avg', 'min', 'med', 'p(95)', 'p(99)', 'max'],
    thresholds: {
        checks: ['rate==1'],
        http_req_failed: ['rate<0.01'],
        ...(smoke ? {} : { operation_ms: [id === 'PERF-01' ? 'p(95)<1500' : 'p(95)<1000'] }),
    },
};

function verify(res, label, valid) {
    if (!check(res, { [label]: r => r.headers['X-Performance-Run'] === __ENV.RUN_ID && valid(r) })) {
        fail(label + ' HTTP ' + res.status);
    }
}

export default function () {
    const start = Date.now();
    if (id === 'PERF-01') {
        const form = http.get(base + '/login');
        verify(form, 'Login form with CSRF', r => r.status === 200 && !!r.html().find('input[name=_token]').attr('value'));
        const login = http.post(base + '/login', {
            _token: form.html().find('input[name=_token]').attr('value'),
            'username-email': 'member0', password: 'password',
        });
        verify(login, 'Redirect to dashboard', r => r.status === 302 && r.headers.Location === base + '/dashboard');
        const home = http.get(base + '/dashboard');
        operation.add(Date.now() - start);
        verify(home, 'Authenticated followed feed', r => r.status === 200 && r.body.includes('/logout"')
            && r.body.includes('Perf article 0') && r.body.includes('y/Forum0'));
    } else if (id === 'PERF-02') {
        const explore = http.get(base + '/explore');
        operation.add(explore.timings.duration);
        verify(explore, 'Explore lists 20 articles', r => r.status === 200
            && r.html().find('#posts a.line-clamp-2').size() === 20 && r.body.includes('Perf article'));
    } else if (id === 'PERF-03') {
        const post = http.get(base + '/topics/Forum0/posts/' + __ENV.POST_ID);
        operation.add(post.timings.duration);
        verify(post, 'Post body and comments', r => r.status === 200 && r.body.includes('Discussion body 0')
            && r.body.includes('Perf comment 0-0') && r.body.includes('Perf comment 0-1'));
    } else {
        fail('Unknown scenario');
    }
    if (!smoke) sleep(1);
}

export function handleSummary(data) {
    const metrics = data.metrics;
    const row = { mode: __ENV.MODE, scenario: id, operations: metrics.iterations.values.count,
        requests: metrics.http_reqs.values.count, checks: metrics.checks.values,
        errorRate: metrics.http_req_failed.values.rate, ms: metrics.operation_ms?.values };
    return { stdout: JSON.stringify(row) + '\n', [__ENV.OUTPUT]: JSON.stringify(data, null, 2) };
}
