<?php

use Tests\Factories\GenreFactory;
use Tests\Factories\TopicFactory;
use Tests\Factories\PostFactory;
use Tests\Factories\PostCommentFactory;
use Tests\Factories\UserFactory;
use Tests\Factories\UserVoteFactory;
use Illuminate\Support\Facades\DB;

DB::transaction(function () use ($runtime) {
    fake()->seed(1600);
    (require dirname(__DIR__).'/Factories/roles.php')();
    $genre = GenreFactory::new()->create(['name' => 'Education']);
    for ($i = 0; $i < 20; $i++) {
        $users[] = UserFactory::new()->member()->create([
            'username' => "member$i", 'email' => "member$i@example.test",
        ]);
    }
    for ($i = 0; $i < 10; $i++) {
        $topics[] = TopicFactory::new()->create([
            'name' => "Forum$i", 'owner_id' => $users[1]->id, 'genre_id' => $genre->id,
        ]);
    }
    $users[0]->topicFollowings()->attach($topics[0]->id);
    for ($i = 0; $i < 200; $i++) {
        $post = PostFactory::new()->create([
            'topic_id' => $topics[$i % 10]->id, 'author_id' => $users[1 + $i % 19]->id,
            'title' => "Perf article $i", 'description' => "Discussion body $i",
            'created_at' => now()->subMinutes($i),
        ]);
        if ($i === 0) {
            file_put_contents($runtime.'/post', $post->id);
        }
        for ($j = 0; $j < 5; $j++) {
            $user = $users[($i + $j + 2) % 20];
            UserVoteFactory::new()->upvote()->create(['post_id' => $post->id, 'user_id' => $user->id]);
            if ($j < 2 + $i % 2) {
                PostCommentFactory::new()->create([
                    'post_id' => $post->id, 'author_id' => $user->id, 'message' => "Perf comment $i-$j",
                ]);
            }
        }
    }
});
