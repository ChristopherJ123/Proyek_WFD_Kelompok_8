<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Services\ReportService;
use Illuminate\Support\Facades\Auth;

class ReportController extends Controller
{
    public function __construct(private ReportService $reports) {}

    public function reportPost(Request $request, $postId)
    {
        $validated = $request->validate([
            'post_id' => 'required|exists:posts,id',
            'reason' => 'required|string|max:255',
        ]);

        if (!$this->reports->reportPost(Auth::id(), $postId, $validated['reason'])) {
            return response()->json(['message' => 'You have already reported this post.'], 400);
        }

        return response()->json(['message' => 'Post reported successfully.']);
    }

    public function reportComment(Request $request, $commentId)
    {
        $validated = $request->validate([
            'post_id' => 'required|exists:posts,id',
            'post_comment_id' => 'required|exists:post_comments,id',
            'reason' => 'required|string|max:255',
        ]);

        if (!$this->reports->reportComment(
            Auth::id(), $commentId, $validated['post_id'], $validated['post_comment_id'], $validated['reason']
        )) {
            return response()->json(['message' => 'You have already reported this comment.'], 400);
        }

        return response()->json(['message' => 'Comment has been reported.']);
    }
}
