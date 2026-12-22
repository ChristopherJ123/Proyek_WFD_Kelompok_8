<?php

namespace Tests\Factories;

use App\Models\TopicBlockedUser;
use Illuminate\Database\Eloquent\Factories\Factory;

class TopicBlockedUserFactory extends Factory
{
    protected $model = TopicBlockedUser::class;

    public function definition(): array
    {
        return [
            'user_id' => UserFactory::new(),
            'topic_id' => TopicFactory::new(),
            'reason' => $this->faker->sentence(),
        ];
    }

    public function byModerator(int $moderatorId): static
    {
        return $this->state(['moderator_id' => $moderatorId, 'admin_id' => null]);
    }

    public function byAdmin(int $adminId): static
    {
        return $this->state(['admin_id' => $adminId, 'moderator_id' => null]);
    }
}
