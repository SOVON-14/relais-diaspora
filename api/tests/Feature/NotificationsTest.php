<?php

use App\Mail\EvenementMail;
use App\Models\Mission;
use App\Models\Offer;
use App\Models\Payment;
use App\Models\RequestModel;
use App\Models\User;
use Database\Seeders\GeoSeeder;
use Illuminate\Support\Facades\Mail;

use function Pest\Laravel\postJson;
use function Pest\Laravel\seed;

beforeEach(fn () => seed(GeoSeeder::class));

function notifUser(string $role = 'client'): User
{
    return User::factory()->create(['role' => $role, 'statut' => 'valide']);
}

function notifBearer(User $user): array
{
    app('auth')->forgetGuards();

    return ['Authorization' => 'Bearer '.$user->createToken('t')->plainTextToken];
}

function notifMission(string $statutMission = 'attribuee', string $statutPaiement = 'initie'): array
{
    $client = notifUser('client');
    $intervenant = notifUser('intervenant');

    $demande = RequestModel::create([
        'client_id' => $client->id, 'type' => 'course', 'titre' => 'Courses', 'description' => 'd',
        'lieu' => 'Lomé', 'statut' => 'attribuee',
    ]);

    $offre = Offer::create([
        'request_id' => $demande->id, 'intervenant_id' => $intervenant->id,
        'prix' => 5000, 'delai' => 'Demain', 'statut' => 'acceptee',
    ]);

    $mission = Mission::create([
        'request_id' => $demande->id, 'offer_id' => $offre->id,
        'client_id' => $client->id, 'intervenant_id' => $intervenant->id,
        'statut' => $statutMission,
    ]);

    $payment = Payment::create([
        'mission_id' => $mission->id, 'montant' => 5000,
        'statut' => $statutPaiement, 'idempotency_key' => 'notif-'.uniqid(),
    ]);

    return [$client, $intervenant, $mission, $payment];
}

it('notifie l\'intervenant quand son offre est accepee', function () {
    Mail::fake();

    $client = notifUser('client');
    $intervenant = notifUser('intervenant');

    $demandeId = postJson('/api/v1/requests', [
        'type' => 'course', 'titre' => 'Courses', 'description' => 'd', 'lieu' => 'Lomé',
        'details' => ['articles' => [['nom' => 'Riz', 'quantite' => 1]], 'recu_achat' => true],
    ], notifBearer($client))->assertCreated()->json('id');

    postJson("/api/v1/requests/{$demandeId}/offers", [
        'prix' => 3000, 'delai' => 'Demain',
    ], notifBearer($intervenant))->assertCreated();

    $offreId = Offer::first()->id;
    postJson("/api/v1/offers/{$offreId}/accept", [], notifBearer($client))->assertOk();

    Mail::assertSent(EvenementMail::class, fn (EvenementMail $m) => $m->hasTo($intervenant->email)
        && str_contains($m->titre, 'acceptée'));
});

it('notifie le client au demarrage de la mission', function () {
    Mail::fake();
    [$client, , $mission] = notifMission('attribuee');

    postJson("/api/v1/missions/{$mission->id}/steps", [
        'type' => 'depart', 'position' => 0,
    ], notifBearer($mission->intervenant))->assertCreated();

    expect($mission->fresh()->statut)->toBe('en_cours');
    Mail::assertSent(EvenementMail::class, fn (EvenementMail $m) => $m->hasTo($client->email)
        && str_contains($m->titre, 'démarré'));
});

it('notifie l\'intervenant quand les fonds sont sequestres', function () {
    Mail::fake();
    [, $intervenant, , $payment] = notifMission();

    $payload = [
        'event_id' => 'evt-'.uniqid(),
        'payment_ref' => (string) $payment->id,
        'event' => 'fonds_reçus',
        'montant' => $payment->montant,
    ];
    $corps = json_encode($payload);
    $ts = (string) time();
    $sig = hash_hmac('sha256', $ts.'.'.$corps, config('services.psp.secret'));

    $this->call('POST', '/api/v1/webhooks/psp', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_X_PSP_SIGNATURE' => $sig,
        'HTTP_X_PSP_TIMESTAMP' => $ts,
    ], $corps)->assertOk();

    expect($payment->fresh()->statut)->toBe('sequestre');
    Mail::assertSent(EvenementMail::class, fn (EvenementMail $m) => $m->hasTo($intervenant->email)
        && str_contains($m->titre, 'séquestrés'));
});

it('notifie les deux participants a l\'ouverture d\'un litige', function () {
    Mail::fake();
    [$client, $intervenant, , $payment] = notifMission('en_cours', 'sequestre');

    postJson("/api/v1/payments/{$payment->id}/dispute", ['motif' => 'Retard de livraison'],
        notifBearer($client))->assertOk();

    Mail::assertSent(EvenementMail::class, 2);
    Mail::assertSent(EvenementMail::class, fn (EvenementMail $m) => $m->hasTo($client->email));
    Mail::assertSent(EvenementMail::class, fn (EvenementMail $m) => $m->hasTo($intervenant->email));
});
