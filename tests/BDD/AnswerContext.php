<?php

namespace Tests\BDD;

use App\Models\PostComment;
use Behat\Step\Given;
use Behat\Step\Then;
use Behat\Step\When;
use PHPUnit\Framework\Assert;
use Tests\Factories\PostCommentFactory;

final class AnswerContext extends FeatureContext
{
    private PostComment $previous;

    #[Given('I am the post author')]
    public function author(): void
    {
        $this->client->actingAs($this->post->author);
    }

    #[Given('a different comment is already accepted')]
    public function previousAnswer(): void
    {
        $this->previous = PostCommentFactory::new()->markedAsAnswer()->create(['post_id' => $this->post->id]);
    }

    #[When('I select the comment as the answer')]
    public function selectAnswer(): void
    {
        $url = route('topics.posts.comments.mark-answer', [$this->post->topic, $this->post, $this->comment]);
        $this->response = $this->client->from(route('topics.posts.show', [$this->post->topic, $this->post]))->post($url);
    }

    #[Then('the selected comment should be the only accepted answer')]
    public function selected(): void
    {
        $this->response->assertRedirect(route('topics.posts.show', [$this->post->topic, $this->post]))
            ->assertSessionHas('success');
        $this->assertOnlyAnswer($this->comment);
    }

    #[Then('the previous answer should remain selected')]
    public function unchanged(): void
    {
        $this->assertOnlyAnswer($this->previous);
    }

    private function assertOnlyAnswer(PostComment $expected): void
    {
        $answers = $this->post->comments()->where('is_marked_answer', true)->get();
        Assert::assertSame([$expected->id], $answers->modelKeys());
    }
}
