<?php

namespace App\Services;

use App\Models\Post;
use App\Models\PostComment;
use App\Models\User;

class VoteService
{
    public function toggle(User $user, Post $post, mixed $commentId, mixed $isUpvote): array
    {
        $target = ['post_id' => $post->id, 'post_comment_id' => $commentId];
        $direction = ['is_upvote' => $isUpvote];
        $existing = $user->votes()->where($target + $direction)->first();

        if ($existing) {
            $existing->delete();
        } else {
            $user->votes()->updateOrCreate($target, $direction);
        }

        $subject = filled($commentId) ? PostComment::find($commentId) : $post;

        return [
            'upvote_count' => $subject->votes()->where('is_upvote', '=', true)->count(),
            'downvote_count' => $subject->votes()->where('is_upvote', '=', false)->count(),
        ];
    }
}
