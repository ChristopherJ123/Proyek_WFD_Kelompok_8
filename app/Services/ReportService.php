<?php

namespace App\Services;

use App\Models\UserPostReport;

class ReportService
{
    public function __construct(private UserPostReport $reports) {}

    public function reportPost($userId, $postId, string $reason): bool
    {
        $existing = $this->reports->newQuery()->where('user_id', $userId)
            ->where('post_id', $postId)
            ->whereNull('post_comment_id')
            ->first();

        if ($existing) {
            return false;
        }

        $this->record($userId, $postId, null, $reason);

        return true;
    }

    public function reportComment($userId, $routeCommentId, $postId, $submittedCommentId, string $reason): bool
    {
        // Preserve the original split between the duplicate lookup and the stored target.
        $existing = $this->reports->newQuery()->where('user_id', $userId)
            ->where('post_comment_id', $routeCommentId)
            ->first();

        if ($existing) {
            return false;
        }

        $this->record($userId, $postId, $submittedCommentId, $reason);

        return true;
    }

    private function record($userId, $postId, $commentId, string $reason): void
    {
        $this->reports->newQuery()->create([
            'user_id' => $userId,
            'post_id' => $postId,
            'post_comment_id' => $commentId,
            'report_reason' => $reason,
        ]);
    }
}
