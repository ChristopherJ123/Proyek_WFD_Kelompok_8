<?php

use App\Models\Topic;
use Tests\Factories\PostCommentFactory;
use Tests\Factories\UserFactory;

// Use separate subjects for each mutation in the shared browser database.
$accounts = [];
foreach (['operator', 'retiring', 'candidate', 'reviewer', 'reporter', 'visitor', 'appeal', 'flagged'] as $username) {
    $factory = in_array($username, ['operator', 'retiring'], true)
        ? UserFactory::new()->admin()
        : UserFactory::new()->member();
    $accounts[$username] = $factory->create([
        'username' => $username, 'email' => $username.'@example.test',
    ]);
}

$forum = Topic::where('name', 'Books')->firstOrFail();
$forum->moderators()->attach($accounts['reviewer']->id);
$thread = $forum->posts()->where('title', 'Reading list')->firstOrFail();
foreach (['visitor', 'appeal', 'flagged'] as $username) {
    PostCommentFactory::new()->create([
        'post_id' => $thread->id, 'author_id' => $accounts[$username]->id,
        'message' => "Comment by $username",
    ]);
}
