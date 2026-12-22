<?php

use App\Models\User;
use App\Repositories\TopicBanRepository;
use App\Services\TopicBanService;

beforeEach(function () {
    $this->bans = Mockery::mock(TopicBanRepository::class);
    $this->service = new TopicBanService($this->bans);
    $this->actor = Mockery::mock(User::class)->makePartial();
    $this->actor->id = 4;
});

afterEach(fn () => Mockery::close());

it('sends exactly one issuer to persistence', function ($role, $moderates, $issuer, $reason) {
    $this->actor->role_id = $role;
    $this->bans->expects()->isModerator(5, 4)->andReturn($moderates);
    $this->bans->expects()->exists(5, 3)->andReturnFalse();
    if (isset($issuer['moderator_id'])) {
        $this->bans->expects()->moderatorId(5, 4)->andReturn(11);
    }
    $this->bans->expects()->create(['topic_id' => 5, 'user_id' => 3, 'reason' => $reason] + $issuer);

    expect($this->service->ban($this->actor, 5, 3, $reason))->toBe('banned');
})->with([
    'admin' => [2, false, ['admin_id' => 4], null],
    'moderator record ID differs from user ID' => [1, true, ['moderator_id' => 11], 'spam'],
    'admin takes precedence' => [2, true, ['admin_id' => 4], 'spam'],
]);

it('rejects unauthorized actors before checking for duplicates', function ($role) {
    $this->actor->role_id = $role;
    $this->bans->expects()->isModerator(5, 4)->andReturnFalse();
    $this->bans->shouldNotReceive('exists', 'create');

    expect($this->service->ban($this->actor, 5, 3, null))->toBe('unauthorized');
})->with(['non-moderator' => [1], 'strict role comparison' => ['2']]);

it('does not save duplicate bans', function ($role, $moderates) {
    $this->actor->role_id = $role;
    $this->bans->expects()->isModerator(5, 4)->andReturn($moderates);
    $this->bans->expects()->exists(5, 3)->andReturnTrue();
    $this->bans->shouldNotReceive('create');

    expect($this->service->ban($this->actor, 5, 3, 'spam'))->toBe('duplicate');
})->with(['admin' => [2, false], 'moderator' => [1, true]]);

it('limits unbanning to the selected topic and reports the deletion outcome', function ($role, $moderates, $deleted, $result) {
    $this->actor->role_id = $role;
    $topics = Mockery::mock();
    $this->actor->expects()->moderatedTopics()->andReturn($topics);
    $topics->expects()->where('topic_id', 5)->andReturnSelf();
    $topics->expects()->exists()->andReturn($moderates);
    if ($deleted === null) {
        $this->bans->shouldNotReceive('delete');
    } else {
        $this->bans->expects()->delete(5, 3)->andReturn($deleted);
    }

    expect($this->service->unban($this->actor, 5, 3))->toBe($result);
})->with([
    'admin' => [2, false, 1, 'unbanned'],
    'moderator' => [1, true, 1, 'unbanned'],
    'no permission' => [1, false, null, 'unauthorized'],
    'already unbanned' => [1, true, 0, 'missing'],
    'multiple rows deleted' => [2, true, 2, 'unbanned'],
]);
