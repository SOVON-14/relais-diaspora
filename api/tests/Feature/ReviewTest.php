<?php

use App\Models\Alert;
use App\Models\Mission;
use App\Models\Offer;
use App\Models\RequestModel;
use App\Models\Review;
use App\Models\User;
use Database\Seeders\GeoSeeder;

use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\seed;

beforeEach(function () {
    seed(GeoSeeder::class);
    $this->client = User::factory()->create(['role' => 'client', 'statut' => 'valide']);
    $this->intervenant = User::factory()->create(['role' => 'intervenant', 'statut' => 'valide']);
    $this->mission = missionConfirmee($this->client, $this->intervenant);
});

it('permet au client de laisser un avis apres cloture', function () {
    $token = $this->client->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    postJson("/api/v1/missions/{$this->mission->id}/review", [
        'note' => 5,
        'commentaire' => 'Super intervenant, travail rapide.',
    ], ['Authorization' => "Bearer {$token}"])
        ->assertCreated()
        ->assertJsonPath('note', 5);

    expect(Review::where('mission_id', $this->mission->id)->exists())->toBeTrue();
});

it('refuse l avis a l intervenant', function () {
    $token = $this->intervenant->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    postJson("/api/v1/missions/{$this->mission->id}/review", ['note' => 4], ['Authorization' => "Bearer {$token}"])
        ->assertForbidden();
});

it('refuse un avis sur mission non cloturee', function () {
    $this->mission->update(['statut' => 'en_cours']);
    $token = $this->client->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    postJson("/api/v1/missions/{$this->mission->id}/review", ['note' => 4], ['Authorization' => "Bearer {$token}"])
        ->assertStatus(409);
});

it('refuse un second avis sur la meme mission', function () {
    Review::create([
        'mission_id' => $this->mission->id,
        'auteur_id' => $this->client->id,
        'note' => 3,
        'created_at' => now(),
    ]);
    $token = $this->client->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    postJson("/api/v1/missions/{$this->mission->id}/review", ['note' => 5], ['Authorization' => "Bearer {$token}"])
        ->assertStatus(409);
});

it('valide la note entre 1 et 5', function () {
    $token = $this->client->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    postJson("/api/v1/missions/{$this->mission->id}/review", ['note' => 6], ['Authorization' => "Bearer {$token}"])
        ->assertUnprocessable();
});

it('masque les coordonnees dans le commentaire et cree une alerte', function () {
    $token = $this->client->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    postJson("/api/v1/missions/{$this->mission->id}/review", [
        'note' => 4,
        'commentaire' => 'Travail bien, appelez moi au 90 12 34 56',
    ], ['Authorization' => "Bearer {$token}"])->assertCreated();

    $review = Review::first();
    expect($review->commentaire)->not->toContain('90 12 34 56');
    expect(Alert::where('mission_id', $this->mission->id)->where('type', 'contact_coordonnees')->exists())->toBeTrue();
});

it('expose l avis dans le detail de la mission', function () {
    Review::create([
        'mission_id' => $this->mission->id,
        'auteur_id' => $this->client->id,
        'note' => 4,
        'commentaire' => 'Correct',
        'created_at' => now(),
    ]);
    $token = $this->intervenant->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    getJson("/api/v1/missions/{$this->mission->id}", ['Authorization' => "Bearer {$token}"])
        ->assertOk()
        ->assertJsonPath('review.note', 4);
});

function missionConfirmee(User $client, User $intervenant): Mission
{
    $demande = RequestModel::create([
        'client_id' => $client->id, 'type' => 'course', 'titre' => 't', 'description' => 'd',
        'lieu' => 'Lomé', 'statut' => 'attribuee',
    ]);

    $offre = Offer::create([
        'request_id' => $demande->id, 'intervenant_id' => $intervenant->id,
        'prix' => 1000, 'delai' => 'Demain', 'statut' => 'acceptee',
    ]);

    $mission = Mission::create([
        'request_id' => $demande->id, 'offer_id' => $offre->id,
        'client_id' => $client->id, 'intervenant_id' => $intervenant->id,
        'statut' => 'confirmee', 'cloturee_at' => now(),
    ]);

    return $mission;
}
