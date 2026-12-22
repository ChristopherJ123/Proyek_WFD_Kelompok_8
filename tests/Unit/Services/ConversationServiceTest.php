<?php

use App\Models\DirectMessage;
use App\Models\User;
use App\Services\ConversationService;

beforeEach(function () {
    $this->conversations = new ConversationService();
    $this->message = function (int $sender, int $receiver) {
        $message = new DirectMessage(['sender_id' => $sender, 'target_user_id' => $receiver]);

        return $message->setRelation('sender', (new User())->forceFill(['id' => $sender]))
            ->setRelation('receiver', (new User())->forceFill(['id' => $receiver]));
    };
});

it('checks the selected participant', function ($target, $allowed) {
    expect($this->conversations->canStart(1, $target))->toBe($allowed);
})->with(['self' => [1, false], 'other user' => [2, true]]);

it('selects distinct partners in first-seen order with consecutive keys', function ($pairs, $expected) {
    $messages = collect($pairs)->map(fn ($pair) => ($this->message)(...$pair));
    $partners = $this->conversations->participants($messages, 1);

    expect($partners->map(fn ($user) => $user->id)->all())->toBe($expected);
})->with([
    'outgoing' => [[[1, 2]], [2]],
    'incoming' => [[[3, 1]], [3]],
    'both directions' => [[[1, 2], [2, 1]], [2]],
    'empty inbox' => [[], []],
    'newest first' => [[[3, 1], [1, 3], [2, 1], [1, 3]], [3, 2]],
]);
