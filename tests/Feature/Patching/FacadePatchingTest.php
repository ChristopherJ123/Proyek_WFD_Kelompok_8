<?php

use App\Http\Middleware\AdminOnly;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Testing\TestResponse;

beforeEach(function () {
    $this->authManager = Auth::getFacadeRoot();
    $this->request = Request::create('/admin-dashboard');
    $this->middleware = new AdminOnly();
    $this->denyNext = function () {
        $this->fail('A rejected request reached the protected handler.');
    };
});

afterEach(function () {
    Auth::swap($this->authManager);
});

it('passes the original request to the protected handler for an admin', function () {
    Auth::shouldReceive('check')->once()->andReturnTrue();
    Auth::shouldReceive('user')->once()->andReturn(new User(['role_id' => 2]));

    $response = $this->middleware->handle($this->request, function ($request) {
        expect($request)->toBe($this->request);

        return response('admin content');
    });

    TestResponse::fromBaseResponse($response)->assertOk()->assertContent('admin content');
});

it('redirects a signed-in member with an admin warning', function () {
    Auth::shouldReceive('check')->once()->andReturnTrue();
    Auth::shouldReceive('user')->once()->andReturn(new User(['role_id' => 1]));

    $response = $this->middleware->handle($this->request, $this->denyNext);

    TestResponse::fromBaseResponse($response)->assertRedirect(route('dashboard'))
        ->assertSessionHas('warning', 'You are not an admin!');
});

it('returns a JSON authentication error for a guest', function () {
    Auth::shouldReceive('check')->once()->andReturnFalse();
    Auth::shouldReceive('user')->never();
    $this->request->headers->set('Accept', 'application/json');

    $response = $this->middleware->handle($this->request, $this->denyNext);

    TestResponse::fromBaseResponse($response)->assertUnauthorized()
        ->assertExactJson(['message' => 'Not authenticated.']);
});

it('redirects a browser guest with an authentication warning', function () {
    Auth::shouldReceive('check')->once()->andReturnFalse();
    Auth::shouldReceive('user')->never();

    $response = $this->middleware->handle($this->request, $this->denyNext);

    TestResponse::fromBaseResponse($response)->assertRedirect(route('dashboard'))
        ->assertSessionHas('warning', 'Not authenticated.');
});
