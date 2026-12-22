<?php

use App\Models\Post;
use App\Models\User;
use App\Models\UserVote;
use App\Services\VoteService;

afterEach(fn () => Mockery::close());

it('removes matching votes and upserts other directions', function ($previous, $requested) {
    $user = Mockery::mock(User::class);
    $post = Mockery::mock(Post::class);
    $post->shouldReceive('getAttribute')->with('id')->andReturn(7);
    $votes = Mockery::mock();
    $user->shouldReceive('votes')->andReturn($votes);
    $target = ['post_id' => 7, 'post_comment_id' => null];
    $direction = ['is_upvote' => $requested];
    $votes->shouldReceive('where')->once()->with($target + $direction)->andReturnSelf();

    if ($previous === (bool) $requested) {
        $match = Mockery::mock(UserVote::class);
        $match->shouldReceive('delete')->once();
        $votes->shouldReceive('first')->once()->andReturn($match);
    } else {
        $votes->shouldReceive('first')->once()->andReturnNull();
        $votes->shouldReceive('updateOrCreate')->once()->with($target, $direction);
    }

    $counts = Mockery::mock();
    $post->shouldReceive('votes')->andReturn($counts);
    foreach ([true, false] as $upvote) {
        $query = Mockery::mock();
        $counts->shouldReceive('where')->once()->with('is_upvote', '=', $upvote)->andReturn($query);
        $query->shouldReceive('count')->once()->andReturn($upvote ? 8 : 3);
    }

    expect((new VoteService())->toggle($user, $post, null, $requested))
        ->toBe(['upvote_count' => 8, 'downvote_count' => 3]);
})->with([
    'new upvote' => [null, true],
    'new downvote' => [null, false],
    'remove upvote' => [true, true],
    'remove downvote' => [false, false],
    'change to downvote' => [true, false],
    'change to upvote' => [false, true],
    'form upvote' => [null, '1'],
    'form downvote' => [null, '0'],
    'numeric upvote' => [null, 1],
    'numeric downvote' => [null, 0],
]);
