<?php

use App\Models\Post;
use App\Models\PostComment;
use App\Models\User;
use App\Models\UserPostReport;
use App\Repositories\TopicBanRepository;
use App\Services\AnswerService;
use App\Services\ReportService;
use App\Services\TopicBanService;

afterEach(fn () => Mockery::close());

it('propagates a failed ban insert', function () {
    $actor = (new User())->forceFill(['id' => 4, 'role_id' => 2]);
    $bans = Mockery::mock(TopicBanRepository::class);
    $bans->allows()->isModerator(5, 4)->andReturnFalse();
    $bans->allows()->exists(5, 3)->andReturnFalse();
    $bans->shouldReceive('create')->once()->andThrow(new RuntimeException('Ban insert failed'));

    expect(fn () => (new TopicBanService($bans))->ban($actor, 5, 3, 'Spam'))
        ->toThrow(RuntimeException::class, 'Ban insert failed');
});

it('propagates a failed ban deletion', function () {
    $actor = Mockery::mock(User::class)->makePartial();
    $actor->role_id = 2;
    $topics = Mockery::mock();
    $actor->allows()->moderatedTopics()->andReturn($topics);
    $topics->allows()->where('topic_id', 5)->andReturnSelf();
    $topics->allows()->exists()->andReturnFalse();
    $bans = Mockery::mock(TopicBanRepository::class);
    $bans->expects()->delete(5, 3)->andThrow(new RuntimeException('Ban deletion failed'));

    expect(fn () => (new TopicBanService($bans))->unban($actor, 5, 3))
        ->toThrow(RuntimeException::class, 'Ban deletion failed');
});

it('propagates a failed report insert after the duplicate check', function () {
    $reports = Mockery::mock(UserPostReport::class);
    $query = Mockery::mock();
    $reports->allows()->newQuery()->andReturn($query);
    $query->allows()->where('user_id', 1)->andReturnSelf();
    $query->allows()->where('post_id', 7)->andReturnSelf();
    $query->allows()->whereNull('post_comment_id')->andReturnSelf();
    $query->expects()->first()->ordered()->andReturnNull();
    $query->shouldReceive('create')->once()->ordered()->andThrow(new RuntimeException('Report insert failed'));

    expect(fn () => (new ReportService($reports))->reportPost(1, 7, 'Spam'))
        ->toThrow(RuntimeException::class, 'Report insert failed');
});

it('does not save the selected answer when clearing the old answer fails', function () {
    $post = (new Post())->forceFill(['id' => 7]);
    $post->setRelation('author', (new User())->forceFill(['id' => 2]));
    $comments = Mockery::mock(PostComment::class)->makePartial();
    $query = Mockery::mock();
    $comments->expects()->newQuery()->andReturn($query);
    $query->expects()->where('post_id', 7)->andReturnSelf();
    $query->expects()->update(['is_marked_answer' => false])->andThrow(new RuntimeException('Clear failed'));
    $selected = Mockery::mock(PostComment::class)->makePartial();
    $selected->is_marked_answer = false;
    $selected->shouldNotReceive('save');

    expect(fn () => (new AnswerService($comments))->markAsAnswer(2, $post, $selected))
        ->toThrow(RuntimeException::class, 'Clear failed');
    expect($selected->is_marked_answer)->toBeFalse();
});
