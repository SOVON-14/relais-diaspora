<?php

use App\Models\Alert;
use App\Models\Mission;
use App\Models\Offer;
use App\Models\Payment;
use App\Models\PaymentEntry;
use App\Models\RequestModel;
use App\Models\User;
use Database\Seeders\GeoSeeder;

use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\seed;

beforeEach(fn () => seed(GeoSeeder::class));

function bearerA(User $u): array
{
    app('auth')->forgetGuards();

    return ['Authorization' => 'Bearer '.$u->createToken('t')->plainTextToken];
}

it('un client ne peut pas acceder a l admin', function () {
    getJson('/api/v1/admin/accounts', bearerA(User::factory()->create(['role' => 'client'])))->assertForbidden();
});

it('le responsable valide un intervenant en attente', function () {
    $resp = User::factory()->create(['role' => 'responsable', 'statut' => 'valide']);
    $interv = User::factory()->create(['role' => 'intervenant', 'statut' => 'en_attente']);

    getJson('/api/v1/admin/accounts', bearerA($resp))
        ->assertOk()
        ->assertJsonCount(1, 'data');

    postJson("/api/v1/admin/accounts/{$interv->id}/validate", ['decision' => 'valide'], bearerA($resp))
        ->assertOk()
        ->assertJsonPath('statut', 'valide');

    postJson("/api/v1/admin/accounts/{$interv->id}/validate", ['decision' => 'rejete'], bearerA($resp))
        ->assertConflict();
});

it('le responsable traite une alerte', function () {
    $resp = User::factory()->create(['role' => 'responsable', 'statut' => 'valide']);
    $auteur = User::factory()->create();
    $alerte = Alert::create([
        'type' => 'contact_coordonnees', 'user_id' => $auteur->id,
        'extrait' => '***', 'score' => 0.9, 'statut' => 'nouvelle',
    ]);

    postJson("/api/v1/admin/alerts/{$alerte->id}/resolve", ['decision' => 'avertissement'], bearerA($resp))
        ->assertOk()
        ->assertJsonPath('statut', 'traitee')
        ->assertJsonPath('decision', 'avertissement');
});

it('le responsable tranche un litige en versement', function () {
    $resp = User::factory()->create(['role' => 'responsable', 'statut' => 'valide']);
    [$client, $interv, $mission] = missionSimple();
    $payment = Payment::create([
        'mission_id' => $mission->id, 'montant' => 5000,
        'statut' => 'litige', 'idempotency_key' => 'k1',
    ]);

    getJson('/api/v1/admin/disputes', bearerA($resp))->assertOk()->assertJsonCount(1, 'data');

    postJson("/api/v1/admin/disputes/{$payment->id}/decide", [
        'decision' => 'versement', 'motif' => 'Preuves conformes',
    ], bearerA($resp))->assertOk()->assertJsonPath('statut', 'cloture');

    expect(PaymentEntry::where('payment_id', $payment->id)->where('reference', 'ADMIN-DECISION')->exists())->toBeTrue();
    expect($mission->fresh()->statut)->toBe('confirmee');
});

it('retourne les metriques du detecteur', function () {
    $resp = User::factory()->create(['role' => 'admin', 'statut' => 'valide']);

    getJson('/api/v1/admin/moderation/metrics', bearerA($resp))
        ->assertOk()
        ->assertJsonStructure(['rappel', 'precision', 'corpus_size']);
});

function missionSimple(): array
{
    $client = User::factory()->create(['role' => 'client', 'statut' => 'valide']);
    $interv = User::factory()->create(['role' => 'intervenant', 'statut' => 'valide']);
    $demande = RequestModel::create([
        'client_id' => $client->id, 'type' => 'course', 'titre' => 't', 'description' => 'd',
        'lieu' => 'Lomé', 'statut' => 'publiee',
    ]);
    $offre = Offer::create([
        'request_id' => $demande->id, 'intervenant_id' => $interv->id,
        'prix' => 5000, 'delai' => 'Demain', 'statut' => 'acceptee',
    ]);
    $mission = Mission::create([
        'request_id' => $demande->id, 'offer_id' => $offre->id,
        'client_id' => $client->id, 'intervenant_id' => $interv->id, 'statut' => 'en_cours',
    ]);

    return [$client, $interv, $mission];
}
