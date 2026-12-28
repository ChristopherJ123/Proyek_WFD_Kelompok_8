<?php

use Illuminate\Support\Facades\DB;
use Tests\Factories\GenreFactory;
use Tests\Factories\TopicFactory;
use Tests\Factories\UserFactory;

$size = getenv('PERF_VOLUME');
$totals = match ($size) {
    'small' => [20, 10, 200, 500, 1000],
    'medium' => [100, 50, 1000, 3000, 5000],
    'large' => [500, 100, 2000, 10000, 20000],
};

DB::transaction(function () use ($totals, $runtime) {
    [$members, $forums, $articles, $comments, $votes] = $totals;
    fake()->seed(1700);
    (require dirname(__DIR__).'/Factories/roles.php')();
    $genres = [GenreFactory::new()->create(['name' => 'Education']),
        GenreFactory::new()->create(['name' => 'Art'])];
    for ($i = 0; $i < $members; $i++) {
        $users[] = UserFactory::new()->member()->create([
            'username' => "member$i", 'email' => "member$i@example.test",
        ]);
    }
    for ($i = 0; $i < $forums; $i++) {
        $topics[] = TopicFactory::new()->create([
            'name' => "Forum$i", 'owner_id' => $users[10]->id, 'genre_id' => $genres[$i % 2]->id,
        ]);
    }
    $accounts = getenv('PERF_CAPACITY') ? 50 : 10;
    for ($i = 0; $i < $accounts; $i++) {
        $users[$i]->topicFollowings()->attach($topics[$i]->id);
        $users[$i]->genres()->attach($genres[$i % 2]->id);
    }
    $time = now()->startOfMinute();
    $rows = ['posts' => [], 'post_comments' => [], 'user_votes' => []];
    for ($i = 0; $i < $articles; $i++) {
        $date = $time->copy()->subMinutes($i);
        $rows['posts'][] = [
            'id' => $i + 1, 'topic_id' => $topics[$i % $forums]->id,
            'author_id' => $users[($i + 10) % $members]->id,
            'title' => "Perf article $i", 'description' => "Discussion body $i", 'created_at' => $date,
        ];
        // Keep short and long threads identical across database sizes.
        $count = match ($i) {
            0 => 2, 1 => 40,
            default => intdiv($comments - 42, $articles - 2) + (int) ($i - 2 < ($comments - 42) % ($articles - 2)),
        };
        for ($j = 0; $j < $count; $j++) {
            $rows['post_comments'][] = ['author_id' => $users[($i + $j) % $members]->id,
                'post_id' => $i + 1, 'message' => "Perf comment $i-$j", 'created_at' => $date];
        }
        for ($j = 0; $j < intdiv($votes, $articles); $j++) {
            $rows['user_votes'][] = ['user_id' => $users[($i + $j) % $members]->id,
                'post_id' => $i + 1, 'is_upvote' => true, 'created_at' => $date];
        }
    }
    foreach ($rows as $table => $records) {
        foreach (array_chunk($records, 250) as $batch) {
            DB::table($table)->insert($batch);
        }
    }
    foreach (['users', 'topics', 'posts', 'post_comments', 'user_votes'] as $index => $table) {
        if (DB::table($table)->count() !== $totals[$index]) {
            throw new RuntimeException("Unexpected count for $table");
        }
    }
    file_put_contents($runtime.'/post', '1');
});
