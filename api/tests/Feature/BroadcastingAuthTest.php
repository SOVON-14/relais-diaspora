<?php

use App\Models\Mission;
use App\Models\Offer;
use App\Models\RequestModel;
use App\Models\User;
use Database\Seeders\GeoSeeder;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\DB;

use function Pest\Laravel\postJson;
use function Pest\Laravel\seed;

beforeEach(function () {
    seed(GeoSeeder::class);
    // phpunit.xml force BROADCAST_CONNECTION=null : les canaux sont alors
    // enregistres sur le driver null et jamais verifies. On rebascule sur
    // reverb et on recharge channels.php pour les re-enregistrer dessus.
    config([
        'broadcasting.default' => 'reverb',
        'broadcasting.connections.reverb.key' => 'test-key',
        'broadcasting.connections.reverb.secret' => 'test-secret',
        'broadcasting.connections.reverb.app_id' => 'test-app',
    ]);
    Broadcast::forgetDrivers();
    require base_path('routes/channels.php');
});

function missionTest(): Mission
{
    $client = User::factory()->create(['role' => 'client', 'statut' => 'valide']);
    $intervenant = User::factory()->create(['role' => 'intervenant', 'statut' => 'valide']);

    $demande = RequestModel::create([
        'client_id' => $client->id, 'type' => 'course', 'titre' => 't', 'description' => 'd',
        'lieu' => 'Lomé', 'statut' => 'publiee',
    ]);

    $offre = Offer::create([
        'request_id' => $demande->id, 'intervenant_id' => $intervenant->id,
        'prix' => 1000, 'delai' => 'Demain', 'statut' => 'proposee',
    ]);

    DB::transaction(function () use ($demande, $offre, $client, $intervenant) {
        $offre->update(['statut' => 'acceptee']);
        $demande->update(['statut' => 'attribuee']);
        Mission::create([
            'request_id' => $demande->id, 'offer_id' => $offre->id,
            'client_id' => $client->id, 'intervenant_id' => $intervenant->id,
            'statut' => 'attribuee',
        ]);
    });

    return Mission::first();
}

it('autorise un participant a rejoindre le canal prive de sa mission', function () {
    $mission = missionTest();
    $token = User::where('role', 'client')->first()->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    postJson('/api/v1/broadcasting/auth', [
        'channel_name' => "private-mission.{$mission->id}",
        'socket_id' => '1234.5678',
    ], ['Authorization' => "Bearer {$token}"])
        ->assertOk()
        ->assertJsonStructure(['auth']);
});

it('refuse un tiers sur le meme canal', function () {
    $mission = missionTest();
    $tiers = User::factory()->create(['role' => 'client', 'statut' => 'valide']);
    $token = $tiers->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    postJson('/api/v1/broadcasting/auth', [
        'channel_name' => "private-mission.{$mission->id}",
        'socket_id' => '1234.5678',
    ], ['Authorization' => "Bearer {$token}"])->assertForbidden();
});

it('exige une authentification', function () {
    postJson('/api/v1/broadcasting/auth', [
        'channel_name' => 'private-mission.1',
        'socket_id' => '1234.5678',
    ])->assertUnauthorized();
});
