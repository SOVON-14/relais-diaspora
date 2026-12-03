<?php

use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/user', function () {
        return request()->user();
    })->middleware('auth:sanctum');
});
