<?php

use App\Models\User;
use App\Services\AdminService;

beforeEach(function () {
    $this->users = Mockery::mock(User::class)->makePartial();
    $this->service = new AdminService($this->users);
    $this->target = Mockery::mock(User::class)->makePartial();
});

afterEach(fn () => Mockery::close());

it('saves an existing account as administrator', function ($role) {
    $this->target->role_id = $role;
    $query = Mockery::mock();
    $this->users->allows()->newQuery()->andReturn($query);
    $query->shouldReceive('where')->twice()->with('username', '=', 'bob')->andReturnSelf();
    $query->expects()->exists()->andReturnTrue();
    $query->expects()->first()->andReturn($this->target);
    $this->target->expects()->save()->andReturnTrue();

    expect($this->service->promote('bob'))->toBeTrue()
        ->and($this->target->role_id)->toBe(2);
})->with(['member' => [1], 'already admin' => [2]]);

it('stops when the username is missing', function () {
    $query = Mockery::mock();
    $this->users->expects()->newQuery()->andReturn($query);
    $query->expects()->where('username', '=', 'missing')->andReturnSelf();
    $query->expects()->exists()->andReturnFalse();
    $query->shouldNotReceive('first');

    expect($this->service->promote('missing'))->toBeFalse();
});

it('updates the bound user to the original member role value', function () {
    $this->target->expects()->update(['role_id' => '1'])->andReturnUsing(function ($data) {
        expect($data)->toBe(['role_id' => '1']);
        return true;
    });
    $this->service->remove($this->target);
});
