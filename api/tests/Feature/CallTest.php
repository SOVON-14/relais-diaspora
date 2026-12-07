<?php

use App\Models\Mission;
use App\Models\Offer;
use App\Models\RequestModel;
use App\Models\User;
use Database\Seeders\GeoSeeder;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

use function Pest\Laravel\postJson;
use function Pest\Laravel\seed;

beforeEach(fn () => seed(GeoSeeder::class));

function bearerC(User $u): array
{
    app('auth')->forgetGuards();

    return ['Authorization' => 'Bearer '.$u->createToken('t')->plainTextToken];
}

function missionAppel(string $statut = 'en_cours'): array
{
    $client = User::factory()->create(['role' => 'client', 'statut' => 'valide']);
    $interv = User::factory()->create(['role' => 'intervenant', 'statut' => 'valide']);
    $demande = RequestModel::create([
        'client_id' => $client->id, 'type' => 'service', 'titre' => 't', 'description' => 'd',
        'lieu' => 'Lomé', 'statut' => 'publiee',
    ]);
    $offre = Offer::create([
        'request_id' => $demande->id, 'intervenant_id' => $interv->id,
        'prix' => 5000, 'delai' => 'Demain', 'statut' => 'acceptee',
    ]);
    $mission = Mission::create([
        'request_id' => $demande->id, 'offer_id' => $offre->id,
        'client_id' => $client->id, 'intervenant_id' => $interv->id, 'statut' => $statut,
    ]);

    return [$client, $interv, $mission];
}

it('delivre un jeton LiveKit valide aux participants', function () {
    [, $interv, $mission] = missionAppel();

    $reponse = postJson("/api/v1/missions/{$mission->id}/call-token", [], bearerC($interv))
        ->assertOk()
        ->assertJsonStructure(['token', 'url', 'room', 'expire_le']);

    $payload = JWT::decode($reponse->json('token'), new Key(config('services.livekit.api_secret'), 'HS256'));

    expect($payload->video->roomJoin)->toBeTrue()
        ->and($payload->video->room)->toBe('mission-'.$mission->id);
});

it('refuse le jeton a un tiers', function () {
    [, , $mission] = missionAppel();
    $tiers = User::factory()->create(['role' => 'client', 'statut' => 'valide']);

    postJson("/api/v1/missions/{$mission->id}/call-token", [], bearerC($tiers))->assertForbidden();
});

it('refuse le jeton si la mission n est pas en cours', function () {
    [, $interv, $mission] = missionAppel('attribuee');

    postJson("/api/v1/missions/{$mission->id}/call-token", [], bearerC($interv))->assertConflict();
});
