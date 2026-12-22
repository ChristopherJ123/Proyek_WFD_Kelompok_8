<?php

namespace Tests\Doubles\Fakes;

use App\Repositories\TopicBanRepository;

class InMemoryTopicBanRepository extends TopicBanRepository
{
    private array $bans = [];

    /** @param array<int, array<int, int>> $moderators Topic ID => user ID => moderator row ID */
    public function __construct(private array $moderators = []) {}

    public function isModerator($topicId, $userId): bool
    {
        return isset($this->moderators[$topicId][$userId]);
    }

    public function moderatorId($topicId, $userId)
    {
        return $this->moderators[$topicId][$userId];
    }

    public function exists($topicId, $userId): bool
    {
        return isset($this->bans[$topicId][$userId]);
    }

    public function create(array $data): void
    {
        $this->bans[$data['topic_id']][$data['user_id']][] = $data;
    }

    public function delete($topicId, $userId): int
    {
        $count = count($this->bans[$topicId][$userId] ?? []);
        unset($this->bans[$topicId][$userId]);

        return $count;
    }
}
