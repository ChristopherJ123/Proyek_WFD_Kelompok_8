<?php

namespace App\Services;

use App\Models\User;

class AdminService
{
    public function __construct(private User $users) {}

    public function promote(string $username): bool
    {
        if (!$this->users->newQuery()->where('username', '=', $username)->exists()) {
            return false;
        }

        $user = $this->users->newQuery()->where('username', '=', $username)->first();
        $user->role_id = 2;
        $user->save();

        return true;
    }

    public function remove(User $user): void
    {
        $user->update(['role_id' => '1']);
    }
}
