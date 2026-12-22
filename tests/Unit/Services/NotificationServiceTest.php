<?php

use App\Models\DirectMessage;
use App\Models\Post;
use App\Models\PostComment;
use App\Models\UserVote;
use App\Services\NotificationService;

beforeEach(function () {
    $this->service = new NotificationService();
});

afterEach(fn () => Mockery::close());

it('saves all applicable read flags in one operation', function (
    $marked, $author, $parent, $owner, $alreadyRead, $expected, $saves
) {
    $comment = Mockery::mock(PostComment::class)->makePartial();
    $comment->is_marked_answer = $marked;
    $comment->author_id = $author;
    $comment->is_post_comment_owner_read = false;
    $comment->is_parent_message_owner_read = false;
    $comment->is_post_owner_read = $alreadyRead;
    $comment->setRelation('parent', $parent ? (new PostComment())->forceFill(['author_id' => $parent]) : null);
    $comment->setRelation('post', (new Post())->forceFill(['author_id' => $owner]));
    $comment->shouldReceive('save')->times($saves)->andReturnTrue();

    $this->service->readComment($comment, 1);

    expect([
        $comment->is_post_comment_owner_read,
        $comment->is_parent_message_owner_read,
        $comment->is_post_owner_read,
    ])->toBe($expected);
})->with([
    'accepted answer' => [true, 1, null, 2, false, [true, false, false], 1],
    'unmarked answer' => [false, 1, null, 2, false, [false, false, false], 0],
    'another author and parent' => [true, 2, 2, 2, false, [false, false, false], 0],
    'reply' => [false, 2, 1, 2, false, [false, true, false], 1],
    'post owner' => [false, 2, null, 1, false, [false, false, true], 1],
    'read post' => [false, 2, null, 1, true, [false, false, true], 0],
    'all roles' => [true, 1, 1, 1, false, [true, true, true], 1],
]);

it('recognizes either owner of a vote target', function ($postOwner, $commentOwner, $read) {
    $vote = Mockery::mock(UserVote::class)->makePartial();
    $vote->is_owner_read = false;
    $vote->setRelation('post', (new Post())->forceFill(['author_id' => $postOwner]));
    $vote->setRelation('comment', $commentOwner ? (new PostComment())->forceFill(['author_id' => $commentOwner]) : null);
    $vote->shouldReceive('save')->times((int) $read)->andReturnTrue();

    $this->service->readVote($vote, 1);

    expect($vote->is_owner_read)->toBe($read);
})->with(['post owner' => [1, null, true], 'comment owner' => [2, 1, true], 'neither' => [2, 3, false]]);

it('only marks messages for the recipient', function ($recipient, $read) {
    $message = Mockery::mock(DirectMessage::class)->makePartial();
    $message->target_user_id = $recipient;
    $message->is_read = false;
    $message->shouldReceive('save')->times((int) $read)->andReturnTrue();

    $this->service->readMessage($message, 1);

    expect($message->is_read)->toBe($read);
})->with(['recipient' => [1, true], 'other user' => [2, false]]);
