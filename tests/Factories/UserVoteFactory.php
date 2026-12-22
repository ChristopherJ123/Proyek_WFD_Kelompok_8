<?php

namespace Tests\Factories;

use App\Models\UserVote;
use Illuminate\Database\Eloquent\Factories\Factory;

class UserVoteFactory extends Factory
{
    protected $model = UserVote::class;

    public function definition(): array
    {
        return [
            'user_id' => UserFactory::new(),
            'post_id' => PostFactory::new(),
            'is_upvote' => true,
        ];
    }

    public function upvote(): static
    {
        return $this->state(['is_upvote' => true]);
    }

    public function downvote(): static
    {
        return $this->state(['is_upvote' => false]);
    }
}
