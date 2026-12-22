<?php

namespace App\Http\Controllers;

use App\Services\NotificationService;
use App\Models\PostComment;
use App\Models\UserVote;
use App\Models\DirectMessage;

class NotificationController extends Controller {
    public function index() {
    $userId = auth()->id();

    $comments = PostComment::with(['post.topic', 'author', 'parent'])
        ->where(function ($query) use ($userId) {
            $query
                // CASE 1: Marked as answer (and unread)
                ->orWhere(function ($q) use ($userId) {
                    $q->where('author_id', $userId)
                      ->where('is_marked_answer', true)
                      ->where('is_post_comment_owner_read', false); // fix here
                })

                // CASE 2: Reply to comment
                ->orWhere(function ($q) use ($userId) {
                    $q->whereNotNull('parent_message_id')
                      ->where('is_parent_message_owner_read', false)
                      ->whereHas('parent', function ($parentQuery) use ($userId) {
                          $parentQuery->where('author_id', $userId);
                      });
                })

                // CASE 3: comment was marked as answer
                ->orWhere(function ($q) use ($userId) {
                    $q->whereHas('post', function ($postQuery) use ($userId) {
                        $postQuery->where('author_id', $userId);
                    })->where('is_post_owner_read', false);
                });
        })
        ->get()
        ->map(fn($item) => [
            'type' => 'comment',
            'created_at' => $item->created_at,
            'data' => $item
        ]);

        $dms = DirectMessage::with('sender')
        ->where('target_user_id', $userId)
        ->where('is_read', false)
        ->get()
        ->map(fn($item) => [
            'type' => 'dm',
            'created_at' => $item->created_at,
            'data' => $item
        ]);

    //  Upvotes
        $upvotes = UserVote::with(['user', 'post', 'comment'])
        ->where('is_upvote', true)
        ->where('is_owner_read', false)
        ->where(function ($q) use ($userId) {
            $q->whereHas('post', fn($p) => $p->where('author_id', $userId))
              ->orWhereHas('comment', fn($p) => $p->where('author_id', $userId));
        })
        ->get()
        ->map(fn($item) => [
            'type' => 'upvote',
            'created_at' => $item->created_at,
            'data' => $item
        ]);

        // Combine and sort all by created_at
        $notifications = collect()
            ->merge($comments)
            ->merge($dms)
            ->merge($upvotes)
            ->sortByDesc('created_at');

        // $dd();
    return view('notifications', compact('notifications'));
}

    public function redirect($type, $id, NotificationService $notifications)
    {
        $userId = auth()->id();

        switch ($type) {
            case 'comment':
                $comment = PostComment::with(['post.topic', 'parent'])->findOrFail($id);
                $notifications->readComment($comment, $userId);

                return redirect()->route('topics.posts.show', [$comment->post->topic, $comment->post]);

            case 'upvote':
                $vote = UserVote::with(['post.topic', 'comment.post.topic'])->findOrFail($id);
                $notifications->readVote($vote, $userId);

                if ($vote->post) {
                    return redirect()->route('topics.posts.show', [$vote->post->topic, $vote->post]);
                } elseif ($vote->comment) {
                    return redirect()->route('topics.posts.show', [$vote->comment->post->topic, $vote->comment->post]);
                }
                break;

            case 'dm':
                $dm = DirectMessage::findOrFail($id);
                $notifications->readMessage($dm, $userId);

                return redirect()->route('messages.index', $dm->sender->username);

            default:
                abort(404);
        }
    }
}
