<?php

namespace App\Services;

use App\Models\User;

class TopicFollowService
{
    public function toggle(User $user, int $topicId): bool
    {
        if ($user->topicFollowings()->where('topic_id', '=', $topicId)->exists()) {
            $user->topicFollowings()->detach($topicId);

            return false;
        }

        $user->topicFollowings()->attach($topicId);

        return true;
    }
}
