<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\AdminService;
use Illuminate\Http\Request;

class AdminController extends Controller
{
    public function __construct(private AdminService $admins) {}

    public function index()
    {
        $admins = User::query()->where('role_id', '=', '2')->get();

        return view('admin-dashboard', compact('admins'));
    }

    public function store(Request $request)
    {
        $request->validate([
            'username' => 'required|string'
        ]);

        if ($this->admins->promote($request->username)) {
            return back()->with('success', 'User has been set to admin.');
        } else {
            return back()->with('warning', 'User is not found.');
        }
    }

    public function destroy(User $user)
    {
        $this->admins->remove($user);

        return back()->with('success', 'User has been removed of admin.');
    }
}
