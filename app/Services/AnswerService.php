<?php

namespace App\Services;

use App\Models\Post;
use App\Models\PostComment;

class AnswerService
{
    public function __construct(private PostComment $comments) {}

    public function markAsAnswer($userId, Post $post, PostComment $comment): bool
    {
        if ($userId !== $post->author->id) {
            return false;
        }

        $this->comments->newQuery()->where('post_id', $post->id)->update(['is_marked_answer' => false]);
        $comment->is_marked_answer = true;
        $comment->save();

        return true;
    }
}
