<?php

namespace App\Services;

use App\Models\DirectMessage;
use App\Models\PostComment;
use App\Models\UserVote;

class NotificationService
{
    public function readComment(PostComment $comment, $userId): void
    {
        $updated = false;
        if ($comment->is_marked_answer && $comment->author_id === $userId) {
            $comment->is_post_comment_owner_read = true;
            $updated = true;
        }

        if ($comment->parent && $comment->parent->author_id === $userId) {
            $comment->is_parent_message_owner_read = true;
            $updated = true;
        }

        if ($comment->post->author_id === $userId && !$comment->is_post_owner_read) {
            $comment->is_post_owner_read = true;
            $updated = true;
        }

        if ($updated) {
            $comment->save();
        }
    }

    public function readVote(UserVote $vote, $userId): void
    {
        if (($vote->post && $vote->post->author_id === $userId) ||
            ($vote->comment && $vote->comment->author_id === $userId)) {
            $vote->is_owner_read = true;
            $vote->save();
        }
    }

    public function readMessage(DirectMessage $message, $userId): void
    {
        if ($message->target_user_id === $userId) {
            $message->is_read = true;
            $message->save();
        }
    }
}
