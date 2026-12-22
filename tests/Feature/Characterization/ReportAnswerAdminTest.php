<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

beforeEach(require __DIR__.'/communityFixture.php');

it('validates report reasons and rejects repeat post reports per user', function () {
    $this->postJson('/report/post/7', ['post_id' => 7, 'reason' => str_repeat('x', 256)])
        ->assertUnprocessable()->assertJsonValidationErrors('reason');
    $payload = ['post_id' => 7, 'reason' => str_repeat('x', 255)];
    $this->postJson('/report/post/7', $payload)->assertOk()
        ->assertExactJson(['message' => 'Post reported successfully.']);
    $this->postJson('/report/post/7', $payload)->assertStatus(400)
        ->assertExactJson(['message' => 'You have already reported this post.']);
    $this->actingAs(User::findOrFail(3))->postJson('/report/post/7', $payload)->assertOk();
    $this->assertDatabaseCount('user_post_reports', 2);
    $this->assertDatabaseHas('user_post_reports', [
        'user_id' => 1, 'post_id' => 7, 'post_comment_id' => null, 'report_reason' => $payload['reason'],
    ]);
});

it('separates comment and post duplicates', function () {
    $payload = ['post_id' => 7, 'post_comment_id' => 9, 'reason' => 'Spam'];
    $this->postJson('/report/comment/9', $payload)->assertOk()
        ->assertExactJson(['message' => 'Comment has been reported.']);
    $this->postJson('/report/comment/9', $payload)->assertStatus(400)
        ->assertExactJson(['message' => 'You have already reported this comment.']);
    $this->postJson('/report/post/7', $payload)->assertOk();
    $this->assertDatabaseCount('user_post_reports', 2);
});

it('DEF-002 rejects a conflicting comment ID without duplicating an existing report', function () {
    DB::table('post_comments')->insert(['id' => 10, 'post_id' => 7, 'author_id' => 2, 'message' => 'Other']);
    $payload = ['post_id' => 7, 'post_comment_id' => 10, 'reason' => 'Spam'];
    $this->postJson('/report/comment/10', $payload)->assertOk();
    $this->assertDatabaseHas('user_post_reports', ['user_id' => 1, 'post_comment_id' => 10]);

    $response = $this->postJson('/report/comment/9', $payload);
    $this->assertDatabaseCount('user_post_reports', 1);
    expect($response->status())->toBeIn([400, 422]);
});

it('forbids non-owners without clearing the current answer', function () {
    DB::table('post_comments')->where('id', 9)->update(['is_marked_answer' => true]);
    $this->post('/topics/Testing/posts/7/comments/9/mark-answer')->assertForbidden();
    $this->assertDatabaseHas('post_comments', ['id' => 9, 'is_marked_answer' => true]);
});

it('replaces an answer and keeps it selected on reselection', function () {
    DB::table('post_comments')->insert([
        'id' => 10, 'post_id' => 7, 'author_id' => 1, 'message' => 'Old', 'is_marked_answer' => true,
    ]);
    $this->actingAs(User::findOrFail(2));
    for ($attempt = 0; $attempt < 2; $attempt++) {
        $this->from('/topics/Testing/posts/7')->post('/topics/Testing/posts/7/comments/9/mark-answer')
            ->assertRedirect('/topics/Testing/posts/7')->assertSessionHas('success', 'Marked as answer.');
        $this->assertDatabaseHas('post_comments', ['id' => 10, 'is_marked_answer' => false]);
        $this->assertDatabaseHas('post_comments', ['id' => 9, 'is_marked_answer' => true]);
    }
});

it('blocks admin operations for members', function () {
    $this->post('/admins', ['username' => 'bob'])->assertSessionHas('warning', 'You are not an admin!');
    $this->delete('/admins/bob')->assertSessionHas('warning', 'You are not an admin!');
    $this->assertDatabaseHas('users', ['id' => 2, 'role_id' => 1]);
});

it('warns on missing usernames and supports repeated promotion and removal', function () {
    DB::table('roles')->insert(['id' => 2, 'name' => 'admin']);
    DB::table('users')->where('id', 1)->update(['role_id' => 2]);
    $this->actingAs(User::findOrFail(1))->from('/admin-dashboard');
    $this->post('/admins', ['username' => 'missing'])->assertSessionHas('warning', 'User is not found.');
    foreach ([1, 2] as $attempt) {
        $this->post('/admins', ['username' => 'bob'])->assertRedirect('/admin-dashboard')
            ->assertSessionHas('success', 'User has been set to admin.');
        $this->assertDatabaseHas('users', ['id' => 2, 'role_id' => 2]);
    }
    $this->delete('/admins/bob')->assertRedirect('/admin-dashboard')
        ->assertSessionHas('success', 'User has been removed of admin.');
    $this->assertDatabaseHas('users', ['id' => 2, 'role_id' => 1]);
});
