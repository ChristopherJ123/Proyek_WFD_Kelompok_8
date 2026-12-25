<?php

namespace Tests\BDD;

use Behat\Step\Given;
use Behat\Step\Then;
use Behat\Step\When;
use PHPUnit\Framework\Assert;
use Tests\Factories\UserFactory;

final class AdminContext extends FeatureContext
{
    #[Given('another administrator belongs to the community')]
    public function otherAdmin(): void
    {
        $this->other = UserFactory::new()->admin()->create();
    }

    #[When('I promote the other member')]
    public function promote(): void
    {
        $this->response = $this->client->from('/admin-dashboard')->post('/admins', [
            'username' => $this->other->username,
        ]);
    }

    #[When('I remove the other administrator')]
    public function demote(): void
    {
        $this->response = $this->client->from('/admin-dashboard')->delete(route('admin.destroy', $this->other));
    }

    #[Then('the promotion should succeed')]
    public function promoted(): void
    {
        $this->response->assertRedirect('/admin-dashboard')->assertSessionHas('success');
        Assert::assertSame(2, $this->other->refresh()->role_id);
    }

    #[Then('the other administrator should become a member')]
    public function demoted(): void
    {
        $this->response->assertRedirect('/admin-dashboard')->assertSessionHas('success');
        Assert::assertSame(1, $this->other->refresh()->role_id);
    }

    #[Then('I should be denied and the other member should retain their role')]
    public function forbidden(): void
    {
        $this->response->assertRedirect(route('dashboard'))->assertSessionHas('warning');
        Assert::assertSame(1, $this->other->refresh()->role_id);
    }
}
