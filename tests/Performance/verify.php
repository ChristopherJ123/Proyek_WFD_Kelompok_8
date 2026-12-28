<?php

use Illuminate\Support\Facades\DB;

// Compare multisets, not just totals. Preserve duplicate rows and ignore generated IDs/timestamps.
$completed = (int) ($argv[2] ?? -1);
if (!in_array($completed, [0, 1, 5, 10], true)) {
    throw new InvalidArgumentException('Invalid checkpoint');
}
$plan = json_decode(file_get_contents($runtime.'/plan.json'), true, flags: JSON_THROW_ON_ERROR);
$votes = $follows = $comments = $messages = $alerts = [];
foreach ($plan['stages'] as $vus => $stage) {
    $done = $vus <= $completed;
    foreach ($stage['users'] as $index => $user) {
        $i = $index + 1;
        $actor = $user['actor'];
        $peer = $user['peer'];
        $messages[] = [$plan['owner'], $peer, "Private $vus-$i", 0];
        foreach ($user['alerts'] as $r => $notice) {
            $alerts[] = [$notice['vote'], $notice['post'], $plan['owner'], null, 1,
                (int) ($done && $r < $plan['rounds'])];
        }
        if (!$done) continue;
        $follows[] = [$actor, $stage['topic']];
        foreach ($stage['posts'] as $r => $post) {
            $votes[] = [$post, $actor, null, 0, 0];
            $comments[] = [$post, $actor, null, "Comment $vus-$i-$r"];
            $messages[] = [$actor, $peer, "Message $vus-$i-$r", 1];
        }
    }
}

$compare = function ($query, $fields, $expected) {
    $actual = $query->get($fields)->map(fn ($row) => array_values((array) $row))->all();
    $encode = function ($rows) {
        $keys = array_map(fn ($row) => json_encode($row, JSON_THROW_ON_ERROR), $rows);
        return array_count_values($keys);
    };
    $want = $encode($expected);
    $got = $encode($actual);
    $missing = $extra = [];
    foreach ($want as $key => $count) {
        if ($count > ($got[$key] ?? 0)) $missing[$key] = $count - ($got[$key] ?? 0);
    }
    foreach ($got as $key => $count) {
        if ($count > ($want[$key] ?? 0)) $extra[$key] = $count - ($want[$key] ?? 0);
    }
    return ['columns' => $fields, 'expected' => count($expected), 'actual' => count($actual),
        'missing' => $missing, 'extra' => $extra, 'pass' => !$missing && !$extra];
};
$voteFields = ['post_id', 'user_id', 'post_comment_id', 'is_upvote', 'is_owner_read'];
$result = [
    'PERF-09' => $compare(DB::table('user_votes')->where('user_id', '!=', $plan['owner']), $voteFields, $votes),
    'PERF-10' => $compare(DB::table('user_topic_following'), ['user_id', 'topic_id'], $follows),
    'PERF-11' => $compare(DB::table('post_comments'), ['post_id', 'author_id', 'parent_message_id', 'message'], $comments),
    'PERF-12' => $compare(DB::table('direct_messages'), ['sender_id', 'target_user_id', 'message', 'is_read'], $messages),
    'PERF-13' => $compare(DB::table('user_votes')->where('user_id', $plan['owner']), ['id', ...$voteFields], $alerts),
];
file_put_contents($root."/reports/performance/$id/db-$completed.json", json_encode($result, JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR));
if (in_array(false, array_column($result, 'pass'), true)) exit(1);
