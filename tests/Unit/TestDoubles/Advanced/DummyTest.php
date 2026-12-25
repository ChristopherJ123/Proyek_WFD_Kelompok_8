<?php

use App\Models\Post;
use App\Models\PostComment;
use App\Models\User;
use App\Services\AdminService;
use App\Services\AnswerService;

afterEach(fn () => Mockery::close());

it('rejects a non-author without needing a populated answer candidate', function () {
    $author = (new User())->forceFill(['id' => 2]);
    $post = (new Post())->setRelation('author', $author);
    $dummyComment = new PostComment();

    $service = new AnswerService(new PostComment());

    expect($service->markAsAnswer(1, $post, $dummyComment))->toBeFalse();
});

it('demotes the bound account without needing a username lookup model', function () {
    $dummyLookup = new User();
    $target = Mockery::mock(User::class)->makePartial();
    $target->role_id = 2;
    $target->allows()->update(Mockery::any())->andReturnUsing(function (array $changes) use ($target) {
        $target->fill($changes);

        return true;
    });

    (new AdminService($dummyLookup))->remove($target);

    expect((int) $target->role_id)->toBe(1);
});
