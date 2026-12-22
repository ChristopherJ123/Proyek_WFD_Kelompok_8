<?php

use App\Models\User;
use App\Services\TopicFollowService;

afterEach(fn () => Mockery::close());

it('toggles membership only for the selected topic', function ($initial, $expected) {
    $user = Mockery::mock(User::class);
    $relation = Mockery::mock();
    $user->shouldReceive('topicFollowings')->andReturn($relation);
    $relation->shouldReceive('where')->with('topic_id', '=', 5)->andReturnSelf();
    $relation->shouldReceive('exists')->andReturn($initial, !$initial, $initial);

    $service = new TopicFollowService();
    foreach ($expected as $following) {
        $relation->shouldReceive($following ? 'attach' : 'detach')->once()->with(5)->ordered();
    }
    foreach ($expected as $following) {
        expect($service->toggle($user, 5))->toBe($following);
    }
})->with([
    'follow' => [false, [true]],
    'unfollow' => [true, [false]],
    'restore absent' => [false, [true, false]],
    'restore present' => [true, [false, true]],
    'follow again' => [false, [true, false, true]],
]);
