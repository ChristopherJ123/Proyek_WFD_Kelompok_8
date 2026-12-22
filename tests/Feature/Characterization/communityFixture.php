<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

return function () {
    DB::table('roles')->insert(['id' => 1, 'name' => 'member']);
    foreach (['alice', 'bob', 'carol'] as $index => $name) {
        DB::table('users')->insert([
            'id' => $index + 1, 'role_id' => 1, 'username' => $name,
            'email' => "$name@example.test", 'email_verified_at' => now(),
            'password' => 'unused', 'birth_date' => '2000-01-01',
        ]);
    }
    DB::table('genres')->insert(['id' => 1, 'name' => 'Education']);
    DB::table('topics')->insert([
        'id' => 5, 'owner_id' => 2, 'genre_id' => 1, 'name' => 'Testing', 'description' => 'QA',
    ]);
    DB::table('posts')->insert(['id' => 7, 'topic_id' => 5, 'author_id' => 2, 'title' => 'Example']);
    DB::table('post_comments')->insert(['id' => 9, 'post_id' => 7, 'author_id' => 3, 'message' => 'Reply']);
    $this->actingAs(User::findOrFail(1));
};
