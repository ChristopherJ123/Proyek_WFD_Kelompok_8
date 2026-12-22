<?php

namespace Tests\Factories;

use App\Models\PostComment;
use Illuminate\Database\Eloquent\Factories\Factory;

class PostCommentFactory extends Factory
{
    protected $model = PostComment::class;

    public function definition(): array
    {
        return [
            'post_id' => PostFactory::new(),
            'author_id' => UserFactory::new(),
            'message' => $this->faker->sentence(),
            'is_marked_answer' => false,
        ];
    }

    public function markedAsAnswer(): static
    {
        return $this->state(['is_marked_answer' => true]);
    }

    public function replyTo(PostComment $parent): static
    {
        return $this->state(['post_id' => $parent->post_id, 'parent_message_id' => $parent->id]);
    }
}
