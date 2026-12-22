<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

beforeEach(require __DIR__.'/communityFixture.php');

it('checks reason length, topic existence and permissions before writing', function () {
    $this->postJson('/topics/5/ban/3', ['reason' => str_repeat('a', 256)])
        ->assertUnprocessable()->assertJsonValidationErrors('reason');
    $this->postJson('/topics/99/ban/3')->assertNotFound();
    $this->postJson('/topics/5/ban/3')->assertForbidden()->assertExactJson(['message' => 'Unauthorized']);
    $this->postJson('/topics/5/unban/3')->assertForbidden()->assertExactJson(['message' => 'Unauthorized.']);
    $this->assertDatabaseCount('topic_blocked_users', 0);
});

it('records a moderator ban, rejects duplicates and removes it once', function () {
    DB::table('topic_moderators')->insert(['id' => 11, 'topic_id' => 5, 'user_id' => 1]);
    $reason = str_repeat('b', 255);
    $this->postJson('/topics/5/ban/3', ['reason' => $reason])->assertOk()
        ->assertExactJson(['message' => 'User has been banned from this topic.']);
    $this->assertDatabaseHas('topic_blocked_users', [
        'topic_id' => 5, 'user_id' => 3, 'moderator_id' => 11, 'reason' => $reason,
    ]);
    $this->postJson('/topics/5/ban/3')->assertStatus(400)
        ->assertExactJson(['message' => 'User is already banned from this topic.']);
    $this->actingAs(User::findOrFail(2))->postJson('/topics/5/ban/3')->assertForbidden();
    $this->actingAs(User::findOrFail(1))->postJson('/topics/5/unban/3')->assertOk()
        ->assertExactJson(['message' => 'User has been unbanned from the topic.']);
    $this->postJson('/topics/5/unban/3')->assertNotFound()
        ->assertExactJson(['message' => 'User was not banned or already unbanned.']);
    $this->assertDatabaseCount('topic_blocked_users', 0);
});

it('preserves the existing admin ban attribution when also a moderator', function () {
    DB::table('roles')->insert(['id' => 2, 'name' => 'admin']);
    DB::table('users')->where('id', 1)->update(['role_id' => 2]);
    DB::table('topic_moderators')->insert(['id' => 11, 'topic_id' => 5, 'user_id' => 1]);
    $this->actingAs(User::findOrFail(1))->postJson('/topics/5/ban/3')->assertOk();
    // The current model excludes admin_id from mass assignment.
    $this->assertDatabaseHas('topic_blocked_users', [
        'user_id' => 3, 'topic_id' => 5, 'admin_id' => null, 'moderator_id' => null,
    ]);
});

it('updates all applicable comment flags together', function ($viewer, $read) {
    DB::table('post_comments')->where('id', 9)->update(['author_id' => 2]);
    DB::table('post_comments')->insert([
        'id' => 10, 'post_id' => 7, 'author_id' => 2, 'parent_message_id' => 9,
        'message' => 'Answer', 'is_marked_answer' => true,
    ]);
    $this->actingAs(User::findOrFail($viewer))->get('/notifications/redirect/comment/10')
        ->assertRedirect('/topics/Testing/posts/7');
    $this->assertDatabaseHas('post_comments', [
        'id' => 10, 'is_post_owner_read' => $read, 'is_parent_message_owner_read' => $read,
        'is_post_comment_owner_read' => $read,
    ]);
})->with([[2, true], [1, false]]);

it('marks votes for either author and redirects to the post', function ($viewer, $read) {
    DB::table('user_votes')->insert(['id' => 4, 'post_id' => 7, 'post_comment_id' => 9, 'user_id' => 1]);
    $this->actingAs(User::findOrFail($viewer))->get('/notifications/redirect/upvote/4')
        ->assertRedirect('/topics/Testing/posts/7');
    $this->assertDatabaseHas('user_votes', ['id' => 4, 'is_owner_read' => $read]);
})->with([[1, false], [2, true], [3, true]]);

it('redirects to sender but only marks received messages', function ($viewer, $read) {
    DB::table('direct_messages')->insert(['id' => 4, 'sender_id' => 2, 'target_user_id' => 1, 'message' => 'Hi']);
    $this->actingAs(User::findOrFail($viewer))->get('/notifications/redirect/dm/4')
        ->assertRedirect('/messages/bob');
    $this->assertDatabaseHas('direct_messages', ['id' => 4, 'is_read' => $read]);
})->with([[1, true], [2, false]]);

it('rejects unknown notification types', function () {
    $this->get('/notifications/redirect/unknown/1')->assertNotFound();
});
