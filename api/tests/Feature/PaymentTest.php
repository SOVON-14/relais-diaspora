<?php

use App\Models\Mission;
use App\Models\Payment;
use App\Models\PaymentEntry;
use App\Models\User;
use Database\Seeders\GeoSeeder;

use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\seed;

beforeEach(function () {
    seed(GeoSeeder::class);
    [$this->client, $this->intervenant, $this->mission, $this->payment] = contextePaiement();
});

function bearerU(User $u): array
{
    app('auth')->forgetGuards();

    return ['Authorization' => 'Bearer '.$u->createToken('t')->plainTextToken];
}

function webhookPayload(Payment $p, string $event = 'fonds_reçus'): array
{
    return [
        'event_id' => 'evt-'.uniqid(),
        'payment_ref' => (string) $p->id,
        'event' => $event,
        'montant' => $p->montant,
    ];
}

function signedHeaders(array $payload): array
{
    $corps = json_encode($payload);
    $ts = (string) time();
    $secret = config('services.psp.secret');
    $sig = hash_hmac('sha256', $ts.'.'.$corps, $secret);

    return [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_X_PSP_SIGNATURE' => $sig,
        'HTTP_X_PSP_TIMESTAMP' => $ts,
    ];
}

it('refuse un webhook sans signature valide', function () {
    postJson('/api/v1/webhooks/psp', webhookPayload($this->payment), [
        'HTTP_X_PSP_SIGNATURE' => 'mauvaise',
        'HTTP_X_PSP_TIMESTAMP' => (string) time(),
    ])->assertUnauthorized();
});

it('accepte un webhook signe et passe le paiement en sequestre', function () {
    $payload = webhookPayload($this->payment);

    $this->call('POST', '/api/v1/webhooks/psp', [], [], [], signedHeaders($payload), json_encode($payload))
        ->assertOk();

    expect($this->payment->fresh()->statut)->toBe('sequestre');
    expect(PaymentEntry::where('payment_id', $this->payment->id)->where('sens', 'blocage')->exists())->toBeTrue();
});

it('rejette un webhook rejoue (meme event_id)', function () {
    $payload = webhookPayload($this->payment);
    $headers = signedHeaders($payload);
    $body = json_encode($payload);

    $this->call('POST', '/api/v1/webhooks/psp', [], [], [], $headers, $body)->assertOk();
    // Rejoue le meme corps avec une nouvelle signature : event_id deja vu.
    $headers2 = signedHeaders($payload);
    $this->call('POST', '/api/v1/webhooks/psp', [], [], [], $headers2, $body)->assertOk();

    expect(PaymentEntry::where('payment_id', $this->payment->id)->count())->toBe(2); // init + fonds_reçus seulement
});

it('le client confirme la remise avec le bon code', function () {
    // Avance le paiement jusqu'a sequestre + code_remise pose.
    $payload = webhookPayload($this->payment);
    $this->call('POST', '/api/v1/webhooks/psp', [], [], [], signedHeaders($payload), json_encode($payload));

    $this->mission->update(['code_remise_hash' => hash('sha256', '654321'), 'statut' => 'en_cours']);

    postJson("/api/v1/payments/{$this->payment->id}/confirm-reception", [
        'code_remise' => '654321',
    ], bearerU($this->client))->assertOk()->assertJsonPath('statut', 'versement_envoye');
});

it('rejette un mauvais code de remise', function () {
    $payload = webhookPayload($this->payment);
    $this->call('POST', '/api/v1/webhooks/psp', [], [], [], signedHeaders($payload), json_encode($payload));

    $this->mission->update(['code_remise_hash' => hash('sha256', '654321'), 'statut' => 'en_cours']);

    postJson("/api/v1/payments/{$this->payment->id}/confirm-reception", [
        'code_remise' => '000000',
    ], bearerU($this->client))->assertUnprocessable();
});

it('l intervenant confirme le versement et clot la mission', function () {
    $payload = webhookPayload($this->payment);
    $this->call('POST', '/api/v1/webhooks/psp', [], [], [], signedHeaders($payload), json_encode($payload));

    $this->payment->update(['statut' => 'versement_envoye']);

    postJson("/api/v1/payments/{$this->payment->id}/confirm-payout", [], bearerU($this->intervenant))
        ->assertOk()
        ->assertJsonPath('statut', 'cloture');

    expect($this->mission->fresh()->statut)->toBe('confirmee');
});

it('un tiers ne peut pas confirmer la remise', function () {
    $tiers = User::factory()->create(['role' => 'client', 'statut' => 'valide']);

    postJson("/api/v1/payments/{$this->payment->id}/confirm-reception", [
        'code_remise' => '654321',
    ], bearerU($tiers))->assertForbidden();
});

function contextePaiement(): array
{
    $client = User::factory()->create(['role' => 'client', 'statut' => 'valide']);
    $intervenant = User::factory()->create(['role' => 'intervenant', 'statut' => 'valide']);

    $demande = \App\Models\RequestModel::create([
        'client_id' => $client->id, 'type' => 'course', 'titre' => 't', 'description' => 'd',
        'lieu' => 'Lomé', 'statut' => 'publiee',
    ]);

    $offre = \App\Models\Offer::create([
        'request_id' => $demande->id, 'intervenant_id' => $intervenant->id,
        'prix' => 7000, 'delai' => 'Demain', 'statut' => 'acceptee',
    ]);
    $demande->update(['statut' => 'attribuee']);

    $mission = Mission::create([
        'request_id' => $demande->id, 'offer_id' => $offre->id,
        'client_id' => $client->id, 'intervenant_id' => $intervenant->id,
        'statut' => 'en_cours',
    ]);

    $payment = Payment::create([
        'mission_id' => $mission->id, 'montant' => 7000,
        'statut' => 'initie', 'idempotency_key' => 'cle-test-1',
    ]);
    PaymentEntry::create([
        'payment_id' => $payment->id, 'sens' => 'blocage', 'montant' => 7000,
        'reference' => 'SYS-INIT', 'motif' => 'Creation sequestre',
    ]);

    return [$client, $intervenant, $mission, $payment];
}
