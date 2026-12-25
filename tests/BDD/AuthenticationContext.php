<?php

namespace Tests\BDD;

use Behat\Step\Given;
use Behat\Step\Then;
use Behat\Step\When;
use Illuminate\Support\Facades\Auth;
use PHPUnit\Framework\Assert;
use Tests\Factories\UserFactory;

final class AuthenticationContext extends FeatureContext
{
    #[Given('I have a registered account')]
    public function account(): void
    {
        $this->member = UserFactory::new()->member()->create(['username' => 'alice', 'email' => 'alice@example.test']);
    }

    #[Given('I am logged into my account')]
    public function loggedIn(): void
    {
        $this->client->actingAs($this->member);
    }

    #[When('/^I log in with my (username|email) and the (correct|wrong) password$/')]
    public function login(string $field, string $password): void
    {
        $this->response = $this->client->from('/login')->post('/login', [
            'username-email' => $this->member->$field,
            'password' => $password === 'correct' ? 'password' : 'incorrect',
        ]);
    }

    #[When('I sign out')]
    public function logout(): void
    {
        $this->response = $this->client->get('/logout');
    }

    #[Then('I should reach the dashboard as the account owner')]
    public function authenticated(): void
    {
        $this->response->assertRedirect(route('dashboard'));
        Assert::assertSame($this->member->id, Auth::id());
    }

    #[Then('I should see a login error and remain a guest')]
    public function denied(): void
    {
        $this->response->assertRedirect('/login')->assertSessionHasErrors();
        Assert::assertTrue(Auth::guest());
    }

    #[Then('I should reach the dashboard as a guest')]
    public function signedOut(): void
    {
        $this->response->assertRedirect(route('dashboard'));
        Assert::assertTrue(Auth::guest());
    }
}
