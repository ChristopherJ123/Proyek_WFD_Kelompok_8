<?php

use App\Services\NotificationService;
use Tests\Factories\DirectMessageFactory;
use Tests\Factories\PostCommentFactory;
use Tests\Factories\PostFactory;
use Tests\Factories\TopicFactory;
use Tests\Factories\UserFactory;
use Tests\Factories\UserVoteFactory;

beforeEach(require __DIR__.'/../../Factories/roles.php');

it('builds unsaved accounts with explicit roles', function ($state, $role) {
    $user = UserFactory::new()->$state()->make();

    expect($user->role_id)->toBe($role);
    $this->assertDatabaseCount('users', 0);
})->with(['member' => ['member', 1], 'administrator' => ['admin', 2]]);

it('creates three distinct accounts', function () {
    $users = UserFactory::new()->count(3)->create();

    expect($users->pluck('email')->unique())->toHaveCount(3);
    $this->assertDatabaseCount('users', 3);
});

it('uses the supplied username as the route key', function () {
    $user = UserFactory::new()->make(['username' => 'test_member']);

    expect($user->getRouteKey())->toBe('test_member');
});

it('reuses an explicit post author and topic', function () {
    $topic = TopicFactory::new()->create();
    $author = UserFactory::new()->create();
    $post = PostFactory::new()->withoutDescription()->create([
        'author_id' => $author->id, 'topic_id' => $topic->id,
    ]);

    expect($post->author->is($author))->toBeTrue()
        ->and($post->topic->is($topic))->toBeTrue()
        ->and($post->description)->toBeNull();
    $this->assertDatabaseCount('users', 2);
});

it('creates a marked answer on the parent comment’s post', function () {
    $parent = PostCommentFactory::new()->create();
    $answer = PostCommentFactory::new()->replyTo($parent)->markedAsAnswer()->create();

    expect($answer->parent->is($parent))->toBeTrue()
        ->and($answer->post_id)->toBe($parent->post_id);
    $this->assertDatabaseHas('post_comments', ['id' => $answer->id, 'is_marked_answer' => true]);
});

it('persists the requested vote direction', function ($state, $direction) {
    $vote = UserVoteFactory::new()->$state()->create();

    $this->assertDatabaseHas('user_votes', ['id' => $vote->id, 'is_upvote' => $direction]);
    expect($vote->post->votes()->count())->toBe(1);
})->with(['upvote' => ['upvote', true], 'downvote' => ['downvote', false]]);

it('lets the notification service mark an unread factory message', function () {
    $message = DirectMessageFactory::new()->unread()->create();
    $service = new NotificationService();
    $service->readMessage($message, $message->sender_id);
    $this->assertDatabaseHas('direct_messages', ['id' => $message->id, 'is_read' => false]);
    $service->readMessage($message, $message->target_user_id);
    $this->assertDatabaseHas('direct_messages', ['id' => $message->id, 'is_read' => true]);
});

it('creates the complete post relationship graph from an empty database', function () {
    $post = PostFactory::new()->withDescription('Fixture text')->create();

    expect($post->author)->not->toBeNull()
        ->and($post->topic->owner)->not->toBeNull()
        ->and($post->description)->toBe('Fixture text');
    $this->assertDatabaseHas('genres', ['id' => $post->topic->genre_id]);
});
