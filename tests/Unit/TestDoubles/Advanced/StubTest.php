<?php

use App\Models\User;
use App\Repositories\TopicBanRepository;
use App\Services\AdminService;
use App\Services\TopicBanService;

afterEach(fn () => Mockery::close());

it('declines promotion when the username lookup returns no account', function () {
    $users = Mockery::mock(User::class);
    $lookup = Mockery::mock();
    $users->allows()->newQuery()->andReturn($lookup);
    $lookup->allows()->where('username', '=', 'missing')->andReturnSelf();
    $lookup->allows()->exists()->andReturnFalse();

    expect((new AdminService($users))->promote('missing'))->toBeFalse();
});

it('reports a duplicate for an authorized moderator when a ban already exists', function () {
    $actor = (new User())->forceFill(['id' => 4, 'role_id' => 1]);
    $bans = Mockery::mock(TopicBanRepository::class);
    $bans->allows()->isModerator(5, 4)->andReturnTrue();
    $bans->allows()->exists(5, 3)->andReturnTrue();

    expect((new TopicBanService($bans))->ban($actor, 5, 3, 'Spam'))->toBe('duplicate');
});
