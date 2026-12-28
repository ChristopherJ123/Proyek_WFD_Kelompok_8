<?php

use Illuminate\Support\Facades\DB;
use Tests\Factories\DirectMessageFactory;
use Tests\Factories\GenreFactory;
use Tests\Factories\PostFactory;
use Tests\Factories\TopicFactory;
use Tests\Factories\UserFactory;
use Tests\Factories\UserVoteFactory;

$plan = DB::transaction(function () {
    fake()->seed(1800);
    (require dirname(__DIR__).'/Factories/roles.php')();
    $member = fn ($name) => UserFactory::new()->member()->create([
        'username' => $name, 'email' => "$name@example.test",
    ]);
    $owner = $member('host18');
    $genre = GenreFactory::new()->create(['name' => 'Education']);
    $plan = ['owner' => $owner->id, 'rounds' => 3, 'stages' => []];
    foreach ([1, 5, 10] as $vus) {
        $topic = TopicFactory::new()->create([
            'name' => "Forum$vus", 'owner_id' => $owner->id, 'genre_id' => $genre->id,
        ]);
        $posts = PostFactory::new()->state(['topic_id' => $topic->id, 'description' => 'Transaction fixture']);
        $stage = ['topic' => $topic->id, 'posts' => [], 'users' => []];
        for ($r = 0; $r < $plan['rounds']; $r++) {
            $stage['posts'][] = $posts->create(['author_id' => $owner->id, 'title' => "Shared $vus-$r"])->id;
        }
        for ($i = 1; $i <= $vus; $i++) {
            $actor = $member("sender{$vus}x$i");
            $peer = $member("peer{$vus}x$i");
            $pair = ['actor' => $actor->id, 'peer' => $peer->id, 'alerts' => []];
            // This conversation and the last upvote must remain unread.
            DirectMessageFactory::new()->unread()->create([
                'sender_id' => $owner->id, 'target_user_id' => $peer->id, 'message' => "Private $vus-$i",
            ]);
            for ($r = 0; $r <= $plan['rounds']; $r++) {
                $post = $posts->create(['author_id' => $actor->id, 'title' => "Notice $vus-$i-$r"]);
                $vote = UserVoteFactory::new()->upvote()->create([
                    'post_id' => $post->id, 'user_id' => $owner->id, 'is_owner_read' => false,
                ]);
                $pair['alerts'][] = ['post' => $post->id, 'vote' => $vote->id];
            }
            $stage['users'][] = $pair;
        }
        $plan['stages'][$vus] = $stage;
    }
    return $plan;
});
file_put_contents($runtime.'/plan.json', json_encode($plan, JSON_THROW_ON_ERROR));
