<?php

namespace Tests\Factories;

use App\Models\DirectMessage;
use Illuminate\Database\Eloquent\Factories\Factory;

class DirectMessageFactory extends Factory
{
    protected $model = DirectMessage::class;

    public function definition(): array
    {
        return [
            'sender_id' => UserFactory::new(),
            'target_user_id' => UserFactory::new(),
            'message' => $this->faker->sentence(),
            'is_read' => false,
        ];
    }

    public function read(): static
    {
        return $this->state(['is_read' => true]);
    }

    public function unread(): static
    {
        return $this->state(['is_read' => false]);
    }
}
