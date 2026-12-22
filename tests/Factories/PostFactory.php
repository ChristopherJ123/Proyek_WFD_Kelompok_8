<?php

namespace Tests\Factories;

use App\Models\Post;
use Illuminate\Database\Eloquent\Factories\Factory;

class PostFactory extends Factory
{
    protected $model = Post::class;

    public function definition(): array
    {
        return [
            'author_id' => UserFactory::new(),
            'topic_id' => TopicFactory::new(),
            'title' => $this->faker->sentence(),
            'description' => $this->faker->paragraph(),
        ];
    }

    public function withDescription(string $description): static
    {
        return $this->state(['description' => $description]);
    }

    public function withoutDescription(): static
    {
        return $this->state(['description' => null]);
    }
}
