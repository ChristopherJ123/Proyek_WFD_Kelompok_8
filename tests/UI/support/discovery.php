<?php

use Tests\Factories\GenreFactory;
use Tests\Factories\PostFactory;
use Tests\Factories\PostCommentFactory;
use Tests\Factories\TopicFactory;
use Tests\Factories\UserFactory;
use Tests\Factories\UserVoteFactory;

$reader = UserFactory::new()->member()->create([
    'username' => 'reader', 'email' => 'reader@example.test',
    'birth_date' => '2000-01-01', 'bio' => 'Learning to test',
]);
$author = UserFactory::new()->member()->create([
    'username' => 'bob', 'email' => 'bob@example.test', 'bio' => 'Writing about browsers',
]);
$art = GenreFactory::new()->create(['name' => 'Art']);
$topics = TopicFactory::new()->state(['owner_id' => $reader->id]);
$testing = $topics->create(['genre_id' => $education->id, 'name' => 'Testing']);
$books = $topics->create(['genre_id' => $education->id, 'name' => 'Books']);
$drawing = $topics->create(['genre_id' => $art->id, 'name' => 'Drawing']);
$reader->genres()->attach($education->id);
$reader->topicFollowings()->attach($testing->id);

// Exactly one post spills onto page two. Vote counts reverse the date ranking.
$titles = ['Browser basics', 'Testing forms', 'Keyboard shortcuts', 'Reading list'];
for ($day = 1; $day <= 21; $day++) {
    $topic = $day <= 3 ? $testing : ($day === 4 ? $books : $drawing);
    $post = PostFactory::new()->create([
        'topic_id' => $topic->id, 'author_id' => $author->id,
        'title' => $titles[$day - 1] ?? "Art lesson $day",
        'description' => 'A practical guide',
        'created_at' => sprintf('2025-01-%02d 12:00:00', $day),
    ]);
    // Separate threads for selecting and replacing an answer without adding feed posts.
    if ($day === 3 || $day === 4) {
        $comments = PostCommentFactory::new()->state(['post_id' => $post->id, 'author_id' => $reader->id]);
        $comments->create(['message' => 'First suggestion', 'is_marked_answer' => $day === 3]);
        $comments->create(['message' => 'Second suggestion']);
    }
    foreach (array_slice([$reader, $author], 0, max(0, 3 - $day)) as $voter) {
        UserVoteFactory::new()->upvote()->create(['user_id' => $voter->id, 'post_id' => $post->id]);
    }
}
