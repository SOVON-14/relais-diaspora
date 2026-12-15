<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CallController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\LocationController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\MissionController;
use App\Http\Controllers\OfferController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\RequestController;
use App\Http\Controllers\ReviewController;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;

// Auth WebSocket pour les canaux prives (Sanctum Bearer, pas de CSRF en API-only).
Broadcast::routes(['prefix' => 'api', 'middleware' => ['api', 'auth:sanctum']]);

Route::prefix('v1')->group(function () {
    Route::prefix('auth')->middleware('throttle:10,1')->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);
    });

    // Listes dependantes publiques : utilisees par l'onboarding avant login.
    Route::get('/locations', [LocationController::class, 'index']);

    // Webhook PSP public : l'authentification est la signature HMAC du corps.
    Route::post('/webhooks/psp', [PaymentController::class, 'webhook'])->middleware('throttle:60,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/otp/verify', [AuthController::class, 'otpVerify'])->middleware('throttle:10,1');

        Route::get('/requests', [RequestController::class, 'index']);
        Route::post('/requests', [RequestController::class, 'store'])->middleware('throttle:20,1');
        Route::get('/requests/{demande}', [RequestController::class, 'show']);
        Route::patch('/requests/{demande}', [RequestController::class, 'update']);
        Route::delete('/requests/{demande}', [RequestController::class, 'destroy']);

        Route::post('/requests/{demande}/offers', [OfferController::class, 'store'])->middleware('throttle:20,1');
        Route::post('/offers/{offer}/accept', [OfferController::class, 'accept']);
        Route::post('/offers/{offer}/withdraw', [OfferController::class, 'withdraw']);

        Route::get('/missions', [MissionController::class, 'index']);
        Route::get('/missions/{mission}', [MissionController::class, 'show']);
        Route::post('/missions/{mission}/steps', [MissionController::class, 'storeStep']);
        Route::post('/missions/{mission}/remise', [MissionController::class, 'remise']);

        Route::get('/missions/{mission}/messages', [MessageController::class, 'index']);
        Route::post('/missions/{mission}/messages', [MessageController::class, 'store'])->middleware('throttle:60,1');

        Route::post('/payments', [PaymentController::class, 'store']);
        Route::get('/payments/{payment}', [PaymentController::class, 'show']);
        Route::post('/payments/{payment}/confirm-reception', [PaymentController::class, 'confirmReception']);
        Route::post('/payments/{payment}/confirm-payout', [PaymentController::class, 'confirmPayout']);
        Route::post('/payments/{payment}/dispute', [PaymentController::class, 'dispute']);

        Route::post('/missions/{mission}/call-token', [CallController::class, 'token']);
        Route::post('/missions/{mission}/review', [ReviewController::class, 'store'])->middleware('throttle:10,1');

        Route::post('/documents', [DocumentController::class, 'store'])->middleware('throttle:20,1');
        Route::get('/documents', [DocumentController::class, 'index']);
        Route::get('/documents/{document}/file', [DocumentController::class, 'file']);

        Route::prefix('admin')->middleware('role:responsable,admin')->group(function () {
            Route::get('/accounts', [AdminController::class, 'accounts']);
            Route::post('/accounts/{user}/validate', [AdminController::class, 'validateAccount']);
            Route::get('/documents', [AdminController::class, 'documents']);
            Route::post('/documents/{document}/decide', [AdminController::class, 'decideDocument']);
            Route::get('/documents/{document}/file', [DocumentController::class, 'file']);
            Route::get('/alerts', [AdminController::class, 'alerts']);
            Route::post('/alerts/{alert}/resolve', [AdminController::class, 'resolveAlert']);
            Route::get('/disputes', [AdminController::class, 'disputes']);
            Route::post('/disputes/{payment}/decide', [AdminController::class, 'decideDispute']);
            Route::get('/moderation/metrics', [AdminController::class, 'metrics']);
        });
    });
});
