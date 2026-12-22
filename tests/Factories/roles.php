<?php

use Illuminate\Support\Facades\DB;

return function () {
    DB::table('roles')->insert([
        ['id' => 1, 'name' => 'member'],
        ['id' => 2, 'name' => 'admin'],
    ]);
};
