<?php

namespace Tests\BDD;

use App\Models\UserPostReport;
use Behat\Step\Given;
use Behat\Step\Then;
use Behat\Step\When;
use PHPUnit\Framework\Assert;
use Tests\Factories\PostCommentFactory;

final class ReportContext extends FeatureContext
{
    #[Given('/^I already reported the (post|comment) for spam$/')]
    public function alreadyReported(string $target): void
    {
        $this->report($target);
        $this->response->assertOk();
        $this->onlyReport($target);
    }

    #[When('/^I report the (post|comment) for spam$/')]
    public function report(string $target): void
    {
        $payload = ['post_id' => $this->post->id, 'reason' => 'Spam'];
        $url = route('report.post', $this->post->id);
        if ($target === 'comment') {
            $payload['post_comment_id'] = $this->comment->id;
            $url = route('report.comment', $this->comment->id);
        }

        $this->response = $this->client->postJson($url, $payload);
    }

    #[When('I submit the same report using a different comment in the URL')]
    public function conflict(): void
    {
        $other = PostCommentFactory::new()->create(['post_id' => $this->post->id]);
        $this->response = $this->client->postJson(route('report.comment', $other->id), [
            'post_id' => $this->post->id, 'post_comment_id' => $this->comment->id, 'reason' => 'Spam',
        ]);
    }

    #[Then('/^only my report for the (post|comment) should exist$/')]
    public function onlyReport(string $target): void
    {
        $report = UserPostReport::sole();
        Assert::assertSame($this->member->id, $report->user_id);
        Assert::assertSame($this->post->id, $report->post_id);
        Assert::assertSame($target === 'comment' ? $this->comment->id : null, $report->post_comment_id);
        Assert::assertSame('Spam', $report->report_reason);
    }

    #[Then('the conflicting report should be rejected without a second record')]
    public function rejectConflict(): void
    {
        Assert::assertSame(1, UserPostReport::count(), 'Conflicting report returned HTTP '.$this->response->status());
        Assert::assertContains($this->response->status(), [400, 422]);
        $this->onlyReport('comment');
    }
}
