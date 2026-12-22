<?php

use App\Models\Post;
use App\Models\PostComment;
use App\Models\User;
use App\Services\AnswerService;

beforeEach(function () {
    $this->comments = Mockery::mock(PostComment::class)->makePartial();
    $this->service = new AnswerService($this->comments);
    $this->post = (new Post())->forceFill(['id' => 7]);
    $this->post->setRelation('author', (new User())->forceFill(['id' => 2]));
    $this->selected = Mockery::mock(PostComment::class)->makePartial();
});

afterEach(fn () => Mockery::close());

it('clears answers for the post before saving the selection', function ($rows, $marked) {
    $this->selected->is_marked_answer = $marked;
    $query = Mockery::mock();
    $this->comments->expects()->newQuery()->andReturn($query);
    $query->expects()->where('post_id', 7)->andReturnSelf();
    $query->expects()->update(['is_marked_answer' => false])->globally()->ordered()->andReturn($rows);
    $this->selected->expects()->save()->globally()->ordered()->andReturnTrue();

    expect($this->service->markAsAnswer(2, $this->post, $this->selected))->toBeTrue()
        ->and($this->selected->is_marked_answer)->toBeTrue();
})->with([
    'no previous answer' => [0, false],
    'replace previous answer' => [1, false],
    'same answer selected again' => [1, true],
]);

it('refuses to change answers without strict author identity', function ($actor) {
    $this->comments->shouldNotReceive('newQuery');
    $this->selected->shouldNotReceive('save');

    expect($this->service->markAsAnswer($actor, $this->post, $this->selected))->toBeFalse();
})->with(['different user' => [1], 'string identifier' => ['2']]);
