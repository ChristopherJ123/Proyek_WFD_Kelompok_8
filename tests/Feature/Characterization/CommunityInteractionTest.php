<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    DB::table('roles')->insert(['id' => 1, 'name' => 'member']);
    foreach (['alice', 'bob', 'carol'] as $index => $name) {
        DB::table('users')->insert([
            'id' => $index + 1, 'role_id' => 1, 'username' => $name,
            'email' => "$name@example.test", 'email_verified_at' => now(),
            'password' => 'unused', 'birth_date' => '2000-01-01',
        ]);
    }
    DB::table('genres')->insert(['id' => 1, 'name' => 'Education']);
    DB::table('topics')->insert([
        'id' => 5, 'owner_id' => 2, 'genre_id' => 1, 'name' => 'Testing', 'description' => 'QA',
    ]);
    DB::table('posts')->insert(['id' => 7, 'topic_id' => 5, 'author_id' => 2, 'title' => 'Example']);
    DB::table('post_comments')->insert(['id' => 9, 'post_id' => 7, 'author_id' => 3, 'message' => 'Reply']);
    $this->actingAs(User::findOrFail(1));
});

it('toggles and switches post votes without affecting other voters', function () {
    DB::table('user_votes')->insert(['user_id' => 2, 'post_id' => 7, 'is_upvote' => true]);
    foreach ([[true, 2, 0], [true, 1, 0], [false, 1, 1], [false, 1, 0], ['1', 2, 0], ['0', 1, 1], [true, 2, 0]] as [$vote, $up, $down]) {
        $this->postJson('/posts/7/vote', ['is_upvote' => $vote])
            ->assertOk()->assertExactJson(['upvote_count' => $up, 'downvote_count' => $down]);
        $this->assertDatabaseCount('user_votes', $up + $down);
        $this->assertDatabaseHas('user_votes', ['user_id' => 2, 'is_upvote' => true]);
    }
});

it('keeps comment and post votes separate', function () {
    $this->postJson('/posts/7/vote', ['is_upvote' => true])->assertOk();
    $this->postJson('/posts/7/vote', ['is_upvote' => false, 'post_comment_id' => 9])
        ->assertOk()->assertExactJson(['upvote_count' => 0, 'downvote_count' => 1]);
    $this->postJson('/posts/7/vote', ['is_upvote' => true])
        ->assertOk()->assertExactJson(['upvote_count' => 0, 'downvote_count' => 0]);
    $this->assertDatabaseHas('user_votes', ['post_comment_id' => 9, 'is_upvote' => false]);
});

it('checks bans before validation and writes nothing', function () {
    $this->postJson('/posts/7/vote')->assertUnprocessable()->assertJsonValidationErrors('is_upvote');
    DB::table('topic_blocked_users')->insert(['topic_id' => 5, 'user_id' => 1, 'admin_id' => 2]);
    $this->postJson('/posts/7/vote')->assertForbidden()
        ->assertExactJson(['message' => 'You are banned from voting in this topic.']);
    $this->assertDatabaseCount('user_votes', 0);
});

it('attaches then detaches the current user', function () {
    foreach ([true, false] as $following) {
        $this->postJson('/topics/5/follow')->assertOk()->assertExactJson(['is_following' => $following]);
        $this->assertDatabaseCount('user_topic_following', (int) $following);
    }
});

it('redirects to another participant and rejects self conversations', function () {
    $this->get('/messages/start?username=bob')->assertRedirect('/messages/bob');
    $this->from('/messages')->get('/messages/start?username=alice')
        ->assertRedirect('/messages')->assertSessionHas('error', 'You cannot message yourself.');
});

it('lists only distinct conversation partners in most recent order', function () {
    foreach ([[1, 2], [3, 1], [2, 1], [2, 3]] as $minute => [$sender, $target]) {
        DB::table('direct_messages')->insert([
            'sender_id' => $sender, 'target_user_id' => $target, 'message' => 'Hello',
            'created_at' => now()->addMinutes($minute),
        ]);
    }
    $this->withoutVite()->get('/messages')->assertOk()
        ->assertViewHas('messagedUser', fn ($users) => $users->modelKeys() === [2, 3]);
});
