<?php

namespace Tests\BDD;

use App\Models\Post;
use App\Models\PostComment;
use App\Models\Topic;
use App\Models\User;
use Behat\Behat\Context\Context;
use Behat\Hook\AfterScenario;
use Behat\Hook\BeforeScenario;
use Behat\Step\Given;
use Behat\Step\Then;
use Illuminate\Testing\TestResponse;
use Tests\Factories\PostCommentFactory;
use Tests\Factories\PostFactory;
use Tests\Factories\TopicFactory;
use Tests\Factories\UserFactory;

abstract class FeatureContext implements Context
{
    protected LaravelEnvironment $client;
    protected Topic $topic;
    protected User $other;
    protected Post $post;
    protected PostComment $comment;
    protected User $member;
    protected TestResponse $response;

    #[BeforeScenario]
    public function start(): void
    {
        $this->client = new LaravelEnvironment('scenario');
        $this->client->startScenario();
        (require __DIR__.'/../Factories/roles.php')();
    }

    #[AfterScenario]
    public function finish(): void
    {
        $this->client->finishScenario();
    }

    #[Given('a post with a comment in a topic')]
    public function createPost(): void
    {
        $this->post = PostFactory::new()->create();
        $this->comment = PostCommentFactory::new()->create(['post_id' => $this->post->id]);
    }

    #[Given('I am signed in as a member')]
    public function signIn(): void
    {
        $this->member = UserFactory::new()->member()->create();
        $this->client->actingAs($this->member);
    }

    #[Given('a public topic exists')]
    public function topic(): void
    {
        $this->topic = TopicFactory::new()->create();
    }

    #[Given('I am signed in as an administrator')]
    public function admin(): void
    {
        $this->member = UserFactory::new()->admin()->create();
        $this->client->actingAs($this->member);
    }

    #[Given('another member belongs to the community')]
    public function otherMember(): void
    {
        $this->other = UserFactory::new()->member()->create();
    }

    #[Then('/^the request should return (\d+)$/')]
    public function status(int $status): void
    {
        $this->response->assertStatus($status);
    }
}
