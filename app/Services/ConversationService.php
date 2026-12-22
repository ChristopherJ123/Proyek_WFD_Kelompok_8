<?php

namespace App\Services;

use App\Models\DirectMessage;
use Illuminate\Support\Collection;

class ConversationService
{
    public function canStart(int|string $userId, int|string $targetId): bool
    {
        return $targetId !== $userId;
    }

    /** Messages must be ordered newest first so the first occurrence wins. */
    public function participants(Collection $messages, int|string $userId): Collection
    {
        return $messages
            ->map(fn (DirectMessage $message) => $message->sender_id === $userId
                ? $message->receiver
                : $message->sender)
            ->unique('id')
            ->values();
    }
}
