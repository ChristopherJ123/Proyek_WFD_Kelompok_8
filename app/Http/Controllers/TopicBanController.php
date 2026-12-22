<?php

namespace App\Http\Controllers;

use App\Models\Topic;
use App\Services\TopicBanService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class TopicBanController extends Controller
{
    public function __construct(private TopicBanService $bans) {}

    public function ban(Request $request, $topicId, $userId)
    {
        $request->validate(['reason' => 'nullable|string|max:255']);
        $user = Auth::user();
        Topic::findOrFail($topicId);

        return match ($this->bans->ban($user, $topicId, $userId, $request->reason)) {
            'unauthorized' => response()->json(['message' => 'Unauthorized'], 403),
            'duplicate' => response()->json(['message' => 'User is already banned from this topic.'], 400),
            'banned' => response()->json(['message' => 'User has been banned from this topic.']),
        };
    }

    public function unban(Request $request, $topicId, $userId)
    {
        return match ($this->bans->unban($request->user(), $topicId, $userId)) {
            'unauthorized' => response()->json(['message' => 'Unauthorized.'], 403),
            'missing' => response()->json(['message' => 'User was not banned or already unbanned.'], 404),
            'unbanned' => response()->json(['message' => 'User has been unbanned from the topic.']),
        };
    }
}
