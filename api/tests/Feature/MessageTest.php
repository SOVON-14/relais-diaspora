<?php

use App\Models\Alert;
use App\Models\Message;
use App\Models\Mission;
use App\Models\Offer;
use App\Models\RequestModel;
use App\Models\User;
use App\Services\ContactDetector;
use Database\Seeders\GeoSeeder;
use Illuminate\Support\Facades\DB;

use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\seed;

beforeEach(function () {
    seed(GeoSeeder::class);
    [$this->client, $this->intervenant, $this->mission] = missionPourChat();
});

it('permet aux participants de lire et ecrire dans le chat', function () {
    $tokenClient = $this->client->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    postJson("/api/v1/missions/{$this->mission->id}/messages", [
        'contenu' => 'Bonjour, je suis la',
    ], ['Authorization' => "Bearer {$tokenClient}"])->assertCreated();

    app('auth')->forgetGuards();
    $tokenInterv = $this->intervenant->createToken('t')->plainTextToken;

    getJson("/api/v1/missions/{$this->mission->id}/messages", ['Authorization' => "Bearer {$tokenInterv}"])
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.contenu', 'Bonjour, je suis la');
});

it('interdit le chat a un tiers', function () {
    $tiers = User::factory()->create(['role' => 'client', 'statut' => 'valide']);
    $token = $tiers->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    getJson("/api/v1/missions/{$this->mission->id}/messages", ['Authorization' => "Bearer {$token}"])
        ->assertForbidden();
});

it('cree une alerte quand le detecteur flag le contenu', function () {
    // Simule une detection en injectant un detecteur qui flag tout.
    $this->app->instance(ContactDetector::class, new class extends ContactDetector
    {
        public function analyze(string $texte): array
        {
            return ['flagged' => true, 'score' => 0.95, 'masked' => '*** *** ***'];
        }
    });

    $token = $this->intervenant->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    postJson("/api/v1/missions/{$this->mission->id}/messages", [
        'contenu' => 'mon numero 90 00 00 00',
    ], ['Authorization' => "Bearer {$token}"])->assertCreated();

    $message = Message::first();
    expect($message->flag_contact)->toBeTrue();
    expect($message->contenu_affiche)->toBe('*** *** ***');
    expect(Alert::where('message_id', $message->id)->where('type', 'contact_coordonnees')->exists())->toBeTrue();
});

function missionPourChat(): array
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
        $mission = Mission::create([
            'request_id' => $demande->id, 'offer_id' => $offre->id,
            'client_id' => $client->id, 'intervenant_id' => $intervenant->id,
            'statut' => 'attribuee',
        ]);
    });

    return [$client, $intervenant, Mission::first()];
}
