<?php

namespace App\Services;

use App\Models\User;
use App\Repositories\TopicBanRepository;

class TopicBanService
{
    public function __construct(private TopicBanRepository $bans) {}

    public function ban(User $actor, $topicId, $userId, ?string $reason): string
    {
        $isAdmin = $actor->role_id === 2;
        $isModerator = $this->bans->isModerator($topicId, $actor->id);

        if (!$isAdmin && !$isModerator) {
            return 'unauthorized';
        }

        if ($this->bans->exists($topicId, $userId)) {
            return 'duplicate';
        }

        $data = ['topic_id' => $topicId, 'user_id' => $userId, 'reason' => $reason];
        if ($isAdmin) {
            $data['admin_id'] = $actor->id;
        } else {
            $data['moderator_id'] = $this->bans->moderatorId($topicId, $actor->id);
        }

        $this->bans->create($data);

        return 'banned';
    }

    public function unban(User $actor, $topicId, $userId): string
    {
        $isAdmin = $actor->role_id === 2;
        $isModerator = $actor->moderatedTopics()->where('topic_id', $topicId)->exists();

        if (!$isAdmin && !$isModerator) {
            return 'unauthorized';
        }

        return $this->bans->delete($topicId, $userId) ? 'unbanned' : 'missing';
    }
}
