<?php

use App\Models\Post;
use Tests\Factories\DirectMessageFactory;
use Tests\Factories\PostCommentFactory;
use Tests\Factories\UserFactory;
use Tests\Factories\UserVoteFactory;

$people = [];
foreach (['quiet', 'writer', 'recipient', 'inbox', 'listener', 'painter', 'sketcher', 'artist'] as $name) {
    $people[$name] = UserFactory::new()->member()->create([
        'username' => $name, 'email' => $name.'@example.test',
    ]);
}

// Include both directions and a repeated participant with distinct timestamps.
foreach ([
    ['writer', 'inbox', 'Earlier note'],
    ['inbox', 'recipient', 'Second conversation'],
    ['inbox', 'writer', 'Latest note'],
    ['writer', 'listener', 'Meeting tomorrow'],
] as $index => [$from, $to, $body]) {
    DirectMessageFactory::new()->unread()->create([
        'sender_id' => $people[$from]->id, 'target_user_id' => $people[$to]->id,
        'message' => $body, 'created_at' => '2025-02-01 12:0'.$index.':00',
    ]);
}

// Reuse Bob's Drawing posts so the discovery suite still paginates 21 posts.
$lesson = Post::where('title', 'Art lesson 5')->firstOrFail();
$notes = PostCommentFactory::new()->state(['post_id' => $lesson->id]);
$parent = $notes->create(['author_id' => $people['painter']->id, 'message' => 'Which brush works?']);
$notes->replyTo($parent)->create(['author_id' => $people['writer']->id, 'message' => 'Try a round brush']);
$notes->markedAsAnswer()->create(['author_id' => $people['sketcher']->id, 'message' => 'Use charcoal']);
PostCommentFactory::new()->create([
    'post_id' => Post::where('title', 'Art lesson 6')->firstOrFail()->id,
    'author_id' => $people['artist']->id, 'message' => 'Use soft pastels',
]);
UserVoteFactory::new()->upvote()->create(['post_id' => $lesson->id, 'user_id' => $people['writer']->id]);
