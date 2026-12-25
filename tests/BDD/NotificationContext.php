<?php

namespace Tests\BDD;

use Behat\Step\Given;
use Behat\Step\Then;
use Behat\Step\When;
use Illuminate\Database\Eloquent\Model;
use PHPUnit\Framework\Assert;
use Tests\Factories\DirectMessageFactory;
use Tests\Factories\PostCommentFactory;
use Tests\Factories\PostFactory;
use Tests\Factories\UserVoteFactory;

final class NotificationContext extends FeatureContext
{
    private Model $source;
    private string $type;
    private string $flag;
    private string $destination;

    #[Given('/^I have an unread (accepted answer|reply|post upvote|direct message) notification$/')]
    public function unread(string $kind): void
    {
        $viewer = $this->member->id;
        $this->type = 'comment';
        switch ($kind) {
            case 'accepted answer':
                $this->source = PostCommentFactory::new()->markedAsAnswer()->create(['author_id' => $viewer]);
                $this->flag = 'is_post_comment_owner_read';
                break;
            case 'reply':
                $parent = PostCommentFactory::new()->create(['author_id' => $viewer]);
                $this->source = PostCommentFactory::new()->replyTo($parent)->create();
                $this->flag = 'is_parent_message_owner_read';
                break;
            case 'post upvote':
                $this->type = 'upvote';
                $post = PostFactory::new()->create(['author_id' => $viewer]);
                $this->source = UserVoteFactory::new()->upvote()->create(['post_id' => $post->id]);
                $this->flag = 'is_owner_read';
                break;
            case 'direct message':
                $this->type = 'dm';
                $this->source = DirectMessageFactory::new()->unread()->create(['target_user_id' => $viewer]);
                $this->flag = 'is_read';
                break;
        }

        $this->destination = $this->type === 'dm'
            ? route('messages.index', $this->source->sender)
            : route('topics.posts.show', [$this->source->post->topic, $this->source->post]);
        Assert::assertSame(0, $this->source->refresh()->getAttribute($this->flag));
    }

    #[When('I open that notification')]
    public function open(): void
    {
        $this->response = $this->client->get(route('notifications.redirect', [$this->type, $this->source->id]));
    }

    #[Then('the notification should take me to its destination')]
    public function destination(): void
    {
        $this->response->assertRedirect($this->destination);
    }

    #[Then('it should be marked as read for me')]
    public function read(): void
    {
        Assert::assertSame(1, $this->source->refresh()->getAttribute($this->flag));
    }
}
