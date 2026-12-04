<?php

use App\Models\Mission;
use App\Models\Offer;
use App\Models\Payment;
use App\Models\RequestModel;
use App\Models\User;
use Database\Seeders\GeoSeeder;

use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\seed;

beforeEach(fn () => seed(GeoSeeder::class));

function acteur(string $role = 'client'): User
{
    return User::factory()->create(['role' => $role, 'statut' => 'valide']);
}

function bearer(User $user): array
{
    // Le guard Sanctum met l'user en cache entre requetes d'un meme test :
    // on le reinitialise pour que chaque appel parte avec le bon user.
    app('auth')->forgetGuards();

    return ['Authorization' => 'Bearer '.$user->createToken('t')->plainTextToken];
}

function demandePayload(array $overrides = []): array
{
    return $overrides + [
        'type' => 'course',
        'titre' => 'Courses au marche',
        'description' => 'Acheter des courses a Bè',
        'lieu' => 'Bè, Lomé',
        'budget_plafond' => 5000,
        'details' => ['articles' => [['nom' => 'Riz', 'quantite' => 2]], 'recu_achat' => true],
    ];
}

it('permet a un client de publier une demande', function () {
    $client = acteur('client');

    postJson('/api/v1/requests', demandePayload(), bearer($client))
        ->assertCreated()
        ->assertJsonPath('statut', 'publiee')
        ->assertJsonPath('type', 'course');
});

it('un client peut enregistrer un brouillon puis le publier', function () {
    $client = acteur('client');

    $id = postJson('/api/v1/requests', demandePayload(['brouillon' => true]), bearer($client))
        ->assertCreated()
        ->assertJsonPath('statut', 'brouillon')
        ->json('id');

    // Brouillon invisible dans la liste publique des demandes
    getJson('/api/v1/requests', bearer(acteur('intervenant')))
        ->assertOk()
        ->assertJsonCount(0, 'data');

    // Publication via PATCH
    patchJson("/api/v1/requests/{$id}", demandePayload(['publier' => true]), bearer($client))
        ->assertOk()
        ->assertJsonPath('statut', 'publiee');
});

it('refuse la publication a un intervenant', function () {
    postJson('/api/v1/requests', demandePayload(), bearer(acteur('intervenant')))
        ->assertForbidden();
});

it('valide les details selon le type', function () {
    postJson('/api/v1/requests', demandePayload(['type' => 'service', 'details' => []]), bearer(acteur('client')))
        ->assertUnprocessable();
});

it('liste les demandes publiees', function () {
    $client = acteur('client');
    RequestModel::create(demandePayload() + ['client_id' => $client->id, 'statut' => 'publiee']);

    getJson('/api/v1/requests', bearer($client))
        ->assertOk()
        ->assertJsonCount(1, 'data');
});

it('un intervenant propose une offre et le client l accepte', function () {
    $client = acteur('client');
    $intervenant = acteur('intervenant');
    $demande = RequestModel::create(demandePayload() + ['client_id' => $client->id, 'statut' => 'publiee']);

    $offerId = postJson("/api/v1/requests/{$demande->id}/offers", [
        'prix' => 3000, 'delai' => 'Demain', 'message' => 'Je peux passer',
    ], bearer($intervenant))->assertCreated()->json('id');

    postJson("/api/v1/offers/{$offerId}/accept", [], bearer($client))
        ->assertOk()
        ->assertJsonPath('offer.statut', 'acceptee')
        ->assertJsonPath('mission.statut', 'attribuee');

    expect(Mission::count())->toBe(1);
    expect(Payment::where('montant', 3000)->where('statut', 'initie')->count())->toBe(1);
    expect($demande->fresh()->statut)->toBe('attribuee');
});

it('refuse une offre au-dessus du budget plafond', function () {
    $client = acteur('client');
    $demande = RequestModel::create(demandePayload() + ['client_id' => $client->id, 'statut' => 'publiee']);

    postJson("/api/v1/requests/{$demande->id}/offers", [
        'prix' => 99999, 'delai' => 'Demain',
    ], bearer(acteur('intervenant')))->assertUnprocessable();
});

it('un intervenant non valide ne peut pas proposer', function () {
    $client = acteur('client');
    $intervenant = User::factory()->create(['role' => 'intervenant', 'statut' => 'en_attente']);
    $demande = RequestModel::create(demandePayload() + ['client_id' => $client->id, 'statut' => 'publiee']);

    postJson("/api/v1/requests/{$demande->id}/offers", [
        'prix' => 1000, 'delai' => 'Demain',
    ], bearer($intervenant))->assertForbidden();
});

it('le client ne peut pas accepter sa propre offre ni une offre deja traitee', function () {
    $client = acteur('client');
    $intervenant = acteur('intervenant');
    $demande = RequestModel::create(demandePayload() + ['client_id' => $client->id, 'statut' => 'publiee']);

    $offerId = postJson("/api/v1/requests/{$demande->id}/offers", [
        'prix' => 3000, 'delai' => 'Demain',
    ], bearer($intervenant))->assertCreated()->json('id');

    postJson("/api/v1/offers/{$offerId}/accept", [], bearer($client))->assertOk();
    postJson("/api/v1/offers/{$offerId}/accept", [], bearer($client))->assertConflict();
});

it('l intervenant demarre la mission puis declare la remise', function () {
    [$client, $intervenant, $mission] = missionPrete();

    postJson("/api/v1/missions/{$mission->id}/steps", [
        'type' => 'depart', 'position' => 0,
    ], bearer($intervenant))->assertCreated();

    expect($mission->fresh()->statut)->toBe('en_cours');

    postJson("/api/v1/missions/{$mission->id}/remise", [
        'code_remise' => '123456',
    ], bearer($intervenant))->assertOk();

    expect($mission->fresh()->code_remise_hash)->toBe(hash('sha256', '123456'));
});

it('un tiers ne voit pas la mission', function () {
    [, , $mission] = missionPrete();

    getJson("/api/v1/missions/{$mission->id}", bearer(acteur('client')))->assertForbidden();
});

function missionPrete(): array
{
    $client = acteur('client');
    $intervenant = acteur('intervenant');
    $demande = RequestModel::create(demandePayload() + ['client_id' => $client->id, 'statut' => 'publiee']);

    $offerId = postJson("/api/v1/requests/{$demande->id}/offers", [
        'prix' => 3000, 'delai' => 'Demain',
    ], bearer($intervenant))->assertCreated()->json('id');

    postJson("/api/v1/offers/{$offerId}/accept", [], bearer($client))->assertOk();

    return [$client, $intervenant, Mission::first()];
}
