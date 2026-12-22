<?php

use App\Models\UserPostReport;
use App\Services\ReportService;

beforeEach(function () {
    $model = Mockery::mock(UserPostReport::class);
    $this->query = Mockery::mock();
    $model->allows()->newQuery()->andReturn($this->query);
    $this->service = new ReportService($model);
});

afterEach(fn () => Mockery::close());

it('checks only whole-post reports for this user', function ($user, $post, $duplicate) {
    $this->query->expects()->where('user_id', $user)->andReturnSelf();
    $this->query->expects()->where('post_id', $post)->andReturnSelf();
    $this->query->expects()->whereNull('post_comment_id')->andReturnSelf();
    $this->query->expects()->first()->andReturn($duplicate ? new UserPostReport() : null);
    if ($duplicate) {
        $this->query->shouldNotReceive('create');
    } else {
        $this->query->expects()->create([
            'user_id' => $user, 'post_id' => $post, 'post_comment_id' => null, 'report_reason' => 'Spam',
        ]);
    }

    expect($this->service->reportPost($user, $post, 'Spam'))->toBe(!$duplicate);
})->with([
    'first submission' => [1, 7, false],
    'duplicate' => [1, 7, true],
    'another reporter' => [3, 7, false],
    'another route post' => [1, '8', false],
]);

it('accepts a matching comment target only once per reporter', function ($route, $submitted, $duplicate) {
    $this->query->expects()->where('user_id', 1)->andReturnSelf();
    $this->query->expects()->where('post_comment_id', $route)->andReturnSelf();
    $this->query->expects()->first()->andReturn($duplicate ? new UserPostReport() : null);
    if ($duplicate) {
        $this->query->shouldNotReceive('create');
    } else {
        $this->query->expects()->create([
            'user_id' => 1, 'post_id' => 7, 'post_comment_id' => $submitted, 'report_reason' => 'Off topic',
        ]);
    }

    expect($this->service->reportComment(1, $route, 7, $submitted, 'Off topic'))->toBe(!$duplicate);
})->with([
    'first submission' => ['9', 9, false],
    'duplicate' => ['9', 9, true],
]);

it('DEF-002 rejects conflicting comment IDs without writing', function ($routeAlreadyReported) {
    // A valid implementation may reject the mismatch before querying anything.
    $this->query->allows()->where('user_id', 1)->andReturnSelf();
    $this->query->allows()->where('post_comment_id', '9')->andReturnSelf();
    $this->query->allows()->first()->andReturn($routeAlreadyReported ? new UserPostReport() : null);
    $this->query->allows()->create(Mockery::any());

    $accepted = $this->service->reportComment(1, '9', 7, 10, 'Off topic');

    expect($accepted)->toBeFalse();
    $this->query->shouldNotHaveReceived('create');
})->with([
    'route comment not yet reported' => [false],
    'route comment already reported' => [true],
]);
