<?php

namespace Tests\BDD;

use App\Models\Post;
use App\Models\PostComment;
use App\Models\User;
use App\Models\UserVote;
use Behat\Behat\Context\Context;
use Behat\Hook\AfterScenario;
use Behat\Hook\BeforeScenario;
use Behat\Step\Given;
use Behat\Step\Then;
use Behat\Step\When;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Assert;
use Tests\Factories\PostCommentFactory;
use Tests\Factories\PostFactory;
use Tests\Factories\TopicBlockedUserFactory;
use Tests\Factories\UserFactory;
use Tests\Factories\UserVoteFactory;

final class VotingContext implements Context
{
    private LaravelEnvironment $client;
    private Post $post;
    private PostComment $comment;
    private User $member;
    private TestResponse $response;

    #[BeforeScenario]
    public function start(): void
    {
        $this->client = new LaravelEnvironment('voting');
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

    #[Given('I am banned from the topic')]
    public function banMember(): void
    {
        TopicBlockedUserFactory::new()->create([
            'topic_id' => $this->post->topic_id,
            'user_id' => $this->member->id,
        ]);
    }

    #[Given('/^my current post vote is (none|upvote|downvote)$/')]
    public function existingVote(string $direction): void
    {
        if ($direction !== 'none') {
            UserVoteFactory::new()->create([
                'post_id' => $this->post->id,
                'user_id' => $this->member->id,
                'is_upvote' => $direction === 'upvote',
            ]);
        }
    }

    #[When('/^I submit my (upvote|downvote) on the (post|comment)$/')]
    public function vote(string $direction, string $target): void
    {
        $payload = ['is_upvote' => $direction === 'upvote'];
        if ($target === 'comment') {
            $payload['post_comment_id'] = $this->comment->id;
        }
        $this->submit($payload);
    }

    #[When('I submit a vote without a direction')]
    public function missingDirection(): void
    {
        $this->submit([]);
    }

    private function submit(array $payload): void
    {
        $this->response = $this->client->postJson(route('posts.vote', $this->post), $payload);
    }

    #[Then('/^the vote totals should be (\d+) up and (\d+) down$/')]
    public function totals(int $up, int $down): void
    {
        $this->response->assertOk()->assertExactJson(['upvote_count' => $up, 'downvote_count' => $down]);
    }

    #[Then('/^my stored (post|comment) vote should be (none|upvote|downvote)$/')]
    public function storedVote(string $target, string $expected): void
    {
        $votes = $this->member->votes()->where('post_id', $this->post->id)
            ->where('post_comment_id', $target === 'comment' ? $this->comment->id : null)
            ->pluck('is_upvote')->map(fn ($value) => (bool) $value)->all();

        Assert::assertSame($expected === 'none' ? [] : [$expected === 'upvote'], $votes);
    }

    #[Then('/^the vote should be rejected with status (401|403|422)$/')]
    public function rejected(int $status): void
    {
        $this->response->assertStatus($status);
        if ($status === 422) {
            $this->response->assertJsonValidationErrors('is_upvote');
        }
    }

    #[Then('no votes should be stored')]
    public function noVotes(): void
    {
        Assert::assertSame(0, UserVote::count());
    }
}
