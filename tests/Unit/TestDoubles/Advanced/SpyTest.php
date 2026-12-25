<?php

use App\Models\User;
use App\Models\UserPostReport;
use App\Repositories\TopicBanRepository;
use App\Services\ReportService;
use App\Services\TopicBanService;

afterEach(fn () => Mockery::close());

it('records a single ban with the administrator as issuer', function () {
    $actor = (new User())->forceFill(['id' => 4, 'role_id' => 2]);
    $bans = Mockery::spy(TopicBanRepository::class);
    $bans->allows()->isModerator(5, 4)->andReturnFalse();
    $bans->allows()->exists(5, 3)->andReturnFalse();

    $result = (new TopicBanService($bans))->ban($actor, 5, 3, 'Spam');

    expect($result)->toBe('banned');
    $bans->shouldHaveReceived('create')->once()->with([
        'topic_id' => 5, 'user_id' => 3, 'reason' => 'Spam', 'admin_id' => 4,
    ]);
});

it('records no ban writes when a member lacks permission', function () {
    $actor = (new User())->forceFill(['id' => 4, 'role_id' => 1]);
    $bans = Mockery::spy(TopicBanRepository::class);
    $bans->allows()->isModerator(5, 4)->andReturnFalse();

    $result = (new TopicBanService($bans))->ban($actor, 5, 3, null);

    expect($result)->toBe('unauthorized');
    $bans->shouldNotHaveReceived('create');
    $bans->shouldNotHaveReceived('exists');
});

it('records one deletion for the requested topic and user', function () {
    $actor = Mockery::mock(User::class)->makePartial();
    $actor->role_id = 2;
    $topics = Mockery::mock();
    $actor->allows()->moderatedTopics()->andReturn($topics);
    $topics->allows()->where('topic_id', 5)->andReturnSelf();
    $topics->allows()->exists()->andReturnFalse();
    $bans = Mockery::spy(TopicBanRepository::class);
    $bans->allows()->delete(5, 3)->andReturn(1);

    $result = (new TopicBanService($bans))->unban($actor, 5, 3);

    expect($result)->toBe('unbanned');
    $bans->shouldHaveReceived('delete')->with(5, 3)->once();
});

it('records no insert for a duplicate post report', function () {
    $reports = Mockery::mock(UserPostReport::class);
    $query = Mockery::spy();
    $reports->allows()->newQuery()->andReturn($query);
    $query->allows()->where('user_id', 1)->andReturnSelf();
    $query->allows()->where('post_id', 7)->andReturnSelf();
    $query->allows()->whereNull('post_comment_id')->andReturnSelf();
    $query->allows()->first()->andReturn(new UserPostReport());

    $accepted = (new ReportService($reports))->reportPost(1, 7, 'Spam');

    expect($accepted)->toBeFalse();
    $query->shouldHaveReceived('first')->once();
    $query->shouldNotHaveReceived('create');
});
