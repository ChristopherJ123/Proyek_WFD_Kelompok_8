<?php

namespace Tests\BDD;

use App\Models\TopicBlockedUser;
use App\Models\TopicModerator;
use Behat\Step\Given;
use Behat\Step\Then;
use Behat\Step\When;
use PHPUnit\Framework\Assert;
use Tests\Factories\TopicBlockedUserFactory;

final class TopicContext extends FeatureContext
{
    private TopicModerator $moderator;
    private TopicBlockedUser $original;

    #[Given('I already follow the topic')]
    public function following(): void
    {
        $this->member->topicFollowings()->attach($this->topic->id);
    }

    #[When('I toggle the topic follow button')]
    public function toggle(): void
    {
        $this->response = $this->client->postJson(route('topics.follow', $this->topic->id));
    }

    #[Then('I should be following the topic')]
    public function followed(): void
    {
        $this->response->assertOk()->assertExactJson(['is_following' => true]);
        Assert::assertSame([$this->member->id], $this->topic->followers()->get()->modelKeys());
    }

    #[Then('I should no longer follow the topic')]
    public function unfollowed(): void
    {
        $this->response->assertOk()->assertExactJson(['is_following' => false]);
        $this->noFollowers();
    }

    #[Then('the topic should have no followers')]
    public function noFollowers(): void
    {
        Assert::assertSame(0, $this->topic->followers()->count());
    }

    #[Given('I moderate the topic')]
    public function moderator(): void
    {
        $this->signIn();
        $this->grantModerator();
    }

    #[Given('I am an administrator who moderates the topic')]
    public function bothRoles(): void
    {
        $this->admin();
        $this->grantModerator();
    }

    private function grantModerator(): void
    {
        $this->moderator = TopicModerator::create(['topic_id' => $this->topic->id, 'user_id' => $this->member->id]);
    }

    #[Given('the other member is already banned')]
    public function existingBan(): void
    {
        $this->original = TopicBlockedUserFactory::new()->byModerator($this->moderator->id)->create([
            'topic_id' => $this->topic->id, 'user_id' => $this->other->id, 'reason' => 'Original',
        ]);
    }

    #[When('I ban the other member for spam')]
    public function ban(): void
    {
        $this->response = $this->client->postJson(route('topics.ban', [$this->topic->id, $this->other->id]), [
            'reason' => 'Spam',
        ]);
    }

    #[When('I unban the other member')]
    public function unban(): void
    {
        $this->response = $this->client->postJson(route('topics.unban', [$this->topic->id, $this->other->id]));
    }

    private function storedBan(): TopicBlockedUser
    {
        $ban = $this->topic->blockedUsers()->sole();
        Assert::assertSame($this->other->id, $ban->user_id);

        return $ban;
    }

    #[Then('the moderator record should identify the ban issuer')]
    public function moderatorIssuer(): void
    {
        $ban = $this->storedBan();
        Assert::assertSame('Spam', $ban->reason);
        Assert::assertSame($this->moderator->id, $ban->moderator_id);
        Assert::assertNull($ban->admin_id);
    }

    #[Then('the administrator account should identify the ban issuer')]
    public function adminIssuer(): void
    {
        $ban = $this->storedBan();
        Assert::assertSame($this->member->id, $ban->admin_id, 'The ban must retain the administrator ID.');
        Assert::assertNull($ban->moderator_id);
    }

    #[Then('the original ban should remain unchanged')]
    public function unchanged(): void
    {
        $ban = $this->storedBan();
        Assert::assertTrue($ban->is($this->original));
        Assert::assertSame('Original', $ban->reason);
        Assert::assertSame($this->moderator->id, $ban->moderator_id);
    }

    #[Then('the other member should have no ban')]
    public function noBan(): void
    {
        Assert::assertSame(0, $this->topic->blockedUsers()->count());
    }
}
