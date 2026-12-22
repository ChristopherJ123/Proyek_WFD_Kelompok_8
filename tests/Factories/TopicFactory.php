<?php

namespace Tests\Factories;

use App\Models\Topic;
use Illuminate\Database\Eloquent\Factories\Factory;

class TopicFactory extends Factory
{
    protected $model = Topic::class;

    public function definition(): array
    {
        return [
            'owner_id' => UserFactory::new(),
            'genre_id' => GenreFactory::new(),
            'name' => $this->faker->unique()->bothify('Topic-####??'),
            'description' => $this->faker->sentence(),
        ];
    }

}
