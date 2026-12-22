<?php

use App\Repositories\TopicBanRepository;
use App\Services\ReportService;

beforeEach(require __DIR__.'/../Characterization/communityFixture.php');

it('returns the duplicate response when the replacement repository reports a ban', function () {
    $bans = Mockery::mock(TopicBanRepository::class);
    $bans->expects()->isModerator('5', 1)->andReturnTrue();
    $bans->expects()->exists('5', '3')->andReturnTrue();
    $bans->shouldNotReceive('create');
    $this->instance(TopicBanRepository::class, $bans);

    $this->postJson('/topics/5/ban/3')->assertStatus(400)
        ->assertExactJson(['message' => 'User is already banned from this topic.']);
    $this->assertDatabaseCount('topic_blocked_users', 0);
});

it('passes the moderator ban to the replacement repository', function () {
    $bans = Mockery::mock(TopicBanRepository::class);
    $bans->expects()->isModerator('5', 1)->andReturnTrue();
    $bans->expects()->exists('5', '3')->andReturnFalse();
    $bans->expects()->moderatorId('5', 1)->andReturn(11);
    $bans->expects()->create([
        'topic_id' => '5', 'user_id' => '3', 'reason' => 'Spam', 'moderator_id' => 11,
    ]);
    $this->instance(TopicBanRepository::class, $bans);

    $this->postJson('/topics/5/ban/3', ['reason' => 'Spam'])->assertOk()
        ->assertExactJson(['message' => 'User has been banned from this topic.']);
    $this->assertDatabaseCount('topic_blocked_users', 0);
});

it('rejects a non-moderator before any ban lookup or write', function () {
    $bans = Mockery::mock(TopicBanRepository::class);
    $bans->expects()->isModerator('5', 1)->andReturnFalse();
    $bans->shouldNotReceive('exists', 'create');
    $this->instance(TopicBanRepository::class, $bans);

    $this->postJson('/topics/5/ban/3')->assertForbidden()
        ->assertExactJson(['message' => 'Unauthorized']);
    $this->assertDatabaseCount('topic_blocked_users', 0);
});

it('maps a rejected report from the replacement service to HTTP 400', function () {
    $reports = Mockery::mock(ReportService::class);
    $reports->expects()->reportPost(1, '7', 'Spam')->andReturnFalse();
    $this->instance(ReportService::class, $reports);

    $this->postJson('/report/post/7', ['post_id' => 7, 'reason' => 'Spam'])
        ->assertStatus(400)->assertExactJson(['message' => 'You have already reported this post.']);
    $this->assertDatabaseCount('user_post_reports', 0);
});
