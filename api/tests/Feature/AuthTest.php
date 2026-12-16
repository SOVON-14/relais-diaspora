<?php

use App\Mail\OtpMail;
use App\Models\Otp;
use App\Models\User;
use Database\Seeders\GeoSeeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\seed;

beforeEach(fn () => seed(GeoSeeder::class));

it('cree un compte client avec token', function () {
    $response = postJson('/api/v1/auth/register', [
        'pseudonyme' => 'nouveau_user',
        'email' => 'nouveau@example.com',
        'password' => 'motdepasse123',
        'consentement' => true,
        'role' => 'client',
    ]);

    $response->assertCreated()
        ->assertJsonStructure(['user' => ['id', 'pseudonyme', 'email', 'role', 'statut'], 'token']);

    expect(User::where('email', 'nouveau@example.com')->value('statut'))->toBe('valide');
});

it('cree un intervenant en attente avec OTP', function () {
    postJson('/api/v1/auth/register', [
        'pseudonyme' => 'interv_test',
        'email' => 'interv@example.com',
        'password' => 'motdepasse123',
        'consentement' => true,
        'role' => 'intervenant',
    ])->assertCreated();

    expect(User::where('email', 'interv@example.com')->value('statut'))->toBe('en_attente');
    expect(Otp::where('objet', 'inscription')->count())->toBe(1);
});

it('envoie un email avec le code OTP a l\'inscription intervenant', function () {
    Mail::fake();

    postJson('/api/v1/auth/register', [
        'pseudonyme' => 'interv_mail',
        'email' => 'interv_mail@example.com',
        'password' => 'motdepasse123',
        'consentement' => true,
        'role' => 'intervenant',
    ])->assertCreated();

    Mail::assertSent(OtpMail::class, fn (OtpMail $mail) => $mail->hasTo('interv_mail@example.com')
        && strlen($mail->code) === 6);
});

it('refuse une inscription sans consentement', function () {
    postJson('/api/v1/auth/register', [
        'pseudonyme' => 'sans_consent',
        'email' => 'sc@example.com',
        'password' => 'motdepasse123',
        'consentement' => false,
    ])->assertUnprocessable();
});

it('connecte un utilisateur valide et renvoie un token', function () {
    User::factory()->create([
        'email' => 'login@example.com',
        'password' => Hash::make('secret123'),
    ]);

    postJson('/api/v1/auth/login', [
        'email' => 'login@example.com',
        'password' => 'secret123',
    ])->assertOk()->assertJsonStructure(['user', 'token']);
});

it('rejette des identifiants invalides', function () {
    postJson('/api/v1/auth/login', [
        'email' => 'inconnu@example.com',
        'password' => 'mauvais',
    ])->assertUnauthorized();
});

it('protège /auth/me et /auth/logout', function () {
    getJson('/api/v1/auth/me')->assertUnauthorized();

    $user = User::factory()->create();
    $token = $user->createToken('test')->plainTextToken;

    getJson('/api/v1/auth/me', ['Authorization' => "Bearer {$token}"])
        ->assertOk()
        ->assertJsonPath('id', $user->id);

    postJson('/api/v1/auth/logout', [], ['Authorization' => "Bearer {$token}"])
        ->assertNoContent();
});

it('verifie un OTP inscription avec le token du user', function () {
    $user = User::factory()->create();
    Otp::create([
        'user_id' => $user->id,
        'email' => $user->email,
        'objet' => 'inscription',
        'code_hash' => hash('sha256', '123456'),
        'expire_le' => now()->addMinutes(10),
    ]);
    $token = $user->createToken('test')->plainTextToken;

    postJson('/api/v1/auth/otp/verify', ['code' => '123456'], ['Authorization' => "Bearer {$token}"])
        ->assertOk()
        ->assertJsonPath('message', 'Code accepte.');

    expect(Otp::first()->consomme_le)->not->toBeNull();
});

it('renvoie 401 (pas 500) sans Accept json sur une route protegee', function () {
    // Regression : API-only sans page login -> le handler tentait route('login').
    $this->get('/api/v1/auth/me')->assertUnauthorized();
});

it('exige une authentification pour verifier un OTP', function () {
    postJson('/api/v1/auth/otp/verify', ['code' => '123456'])->assertUnauthorized();
});

it('refuse le code OTP d\'un autre utilisateur', function () {
    $a = User::factory()->create();
    $b = User::factory()->create();
    Otp::create([
        'user_id' => $b->id,
        'email' => $b->email,
        'objet' => 'inscription',
        'code_hash' => hash('sha256', '123456'),
        'expire_le' => now()->addMinutes(10),
    ]);
    $tokenA = $a->createToken('test')->plainTextToken;

    postJson('/api/v1/auth/otp/verify', ['code' => '123456'], ['Authorization' => "Bearer {$tokenA}"])
        ->assertUnprocessable();

    expect(Otp::first()->consomme_le)->toBeNull();
});

it('bloque apres 5 tentatives de code errone', function () {
    $user = User::factory()->create();
    Otp::create([
        'user_id' => $user->id,
        'email' => $user->email,
        'objet' => 'inscription',
        'code_hash' => hash('sha256', '123456'),
        'expire_le' => now()->addMinutes(10),
    ]);
    $token = $user->createToken('test')->plainTextToken;

    for ($i = 0; $i < 5; $i++) {
        postJson('/api/v1/auth/otp/verify', ['code' => '000000'], ['Authorization' => "Bearer {$token}"])
            ->assertUnprocessable();
    }

    // 6e tentative : meme le bon code est refuse
    postJson('/api/v1/auth/otp/verify', ['code' => '123456'], ['Authorization' => "Bearer {$token}"])
        ->assertUnprocessable();

    expect(Otp::first()->consomme_le)->toBeNull();
});
