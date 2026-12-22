<?php

namespace App\Repositories;

use App\Models\TopicBlockedUser;
use App\Models\TopicModerator;
use Illuminate\Support\Facades\DB;

class TopicBanRepository
{
    public function isModerator($topicId, $userId): bool
    {
        return TopicModerator::where('topic_id', $topicId)->where('user_id', $userId)->exists();
    }

    public function moderatorId($topicId, $userId)
    {
        return TopicModerator::where('topic_id', $topicId)->where('user_id', $userId)->first()->id;
    }

    public function exists($topicId, $userId): bool
    {
        return TopicBlockedUser::where('topic_id', $topicId)->where('user_id', $userId)->exists();
    }

    public function create(array $data): void
    {
        TopicBlockedUser::create($data);
    }

    public function delete($topicId, $userId): int
    {
        return DB::table('topic_blocked_users')->where('topic_id', $topicId)->where('user_id', $userId)->delete();
    }
}
