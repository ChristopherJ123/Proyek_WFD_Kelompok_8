<?php

namespace Tests\Factories;

use App\Models\User;
use Database\Factories\UserFactory as BaseUserFactory;

class UserFactory extends BaseUserFactory
{
    protected $model = User::class;

    public function member(): static
    {
        return $this->state(['role_id' => 1]);
    }

    public function admin(): static
    {
        return $this->state(['role_id' => 2]);
    }
}
