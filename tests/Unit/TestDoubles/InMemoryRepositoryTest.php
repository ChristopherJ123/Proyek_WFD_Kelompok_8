<?php

use App\Models\User;
use App\Services\TopicBanService;
use Tests\Doubles\Fakes\InMemoryTopicBanRepository;

beforeEach(function () {
    $this->repository = new InMemoryTopicBanRepository([5 => [4 => 11]]);
    $this->service = new TopicBanService($this->repository);
    $this->moderator = Mockery::mock(User::class)->makePartial();
    $this->moderator->id = 4;
    $this->moderator->role_id = 1;

    // The unban path checks the actor's relationship outside the repository.
    $topics = Mockery::mock();
    $this->moderator->allows()->moderatedTopics()->andReturn($topics);
    $topics->allows()->where('topic_id', 5)->andReturnSelf();
    $topics->allows()->exists()->andReturnTrue();
});

afterEach(fn () => Mockery::close());

it('remembers the ban only for the selected user and topic', function () {
    expect($this->service->ban($this->moderator, 5, 3, 'Spam'))->toBe('banned')
        ->and($this->repository->exists(5, 3))->toBeTrue()
        ->and($this->repository->exists(5, 2))->toBeFalse()
        ->and($this->repository->exists(6, 3))->toBeFalse();
});

it('refuses a second ban without storing a duplicate', function () {
    $this->service->ban($this->moderator, 5, 3, 'Spam');
    expect($this->service->ban($this->moderator, 5, 3, 'Repeat'))->toBe('duplicate')
        ->and($this->repository->delete(5, 3))->toBe(1);
});

it('removes an existing ban exactly once', function () {
    $this->service->ban($this->moderator, 5, 3, null);
    expect($this->service->unban($this->moderator, 5, 3))->toBe('unbanned')
        ->and($this->repository->exists(5, 3))->toBeFalse()
        ->and($this->service->unban($this->moderator, 5, 3))->toBe('missing');
});

it('allows a new ban after removal', function () {
    $this->service->ban($this->moderator, 5, 3, 'First');
    $this->service->unban($this->moderator, 5, 3);
    expect($this->service->ban($this->moderator, 5, 3, 'Second'))->toBe('banned')
        ->and($this->repository->exists(5, 3))->toBeTrue();
});
