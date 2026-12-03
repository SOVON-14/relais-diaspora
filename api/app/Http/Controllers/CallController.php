<?php

namespace App\Http\Controllers;

use App\Models\Mission;
use Firebase\JWT\JWT;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CallController extends Controller
{
    /**
     * Delivre un jeton d'appel LiveKit de courte duree.
     * LiveKit n'a pas de SDK PHP officiel : le token d'acces est un JWT
     * HS256 (claims `video`) — meme format que les SDK officiels.
     */
    public function token(Request $request, Mission $mission): JsonResponse
    {
        $user = $request->user();

        $participant = $mission->client_id === $user->id
            || $mission->intervenant_id === $user->id
            || in_array($user->role, ['responsable', 'admin'], true);
        abort_unless($participant, 403);

        abort_unless(in_array($mission->statut, ['en_cours', 'preuve_deposee', 'en_route', 'livree'], true), 409);

        $now = now();
        $payload = [
            'iss' => config('services.livekit.api_key'),
            'sub' => 'user-'.$user->id,
            'name' => $user->pseudonyme,
            'nbf' => $now->timestamp,
            'exp' => $now->copy()->addMinutes(15)->timestamp,
            'video' => [
                'roomJoin' => true,
                'room' => 'mission-'.$mission->id,
            ],
        ];

        $jwt = JWT::encode($payload, config('services.livekit.api_secret'), 'HS256');

        return response()->json([
            'token' => $jwt,
            'url' => config('services.livekit.url'),
            'room' => 'mission-'.$mission->id,
            'expire_le' => $now->copy()->addMinutes(15)->toIso8601String(),
        ]);
    }
}
