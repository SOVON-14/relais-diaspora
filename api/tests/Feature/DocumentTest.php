<?php

use App\Models\User;
use App\Models\UserDocument;
use Database\Seeders\GeoSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\seed;

beforeEach(function () {
    seed(GeoSeeder::class);
    Storage::fake('local');
    $this->intervenant = User::factory()->create(['role' => 'intervenant', 'statut' => 'valide']);
    $this->admin = User::factory()->create(['role' => 'admin', 'statut' => 'valide']);
    $this->tiers = User::factory()->create(['role' => 'client', 'statut' => 'valide']);
});

it('permet a un intervenant d uploader une piece', function () {
    $token = $this->intervenant->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    // JPEG 1x1 reel : fake()->image() exige GD, absent de certains environnements.
    $jpeg = base64_decode('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwAA/9k=');

    postJson('/api/v1/documents', [
        'type' => 'cni',
        'document' => UploadedFile::fake()->createWithContent('cni.jpg', $jpeg),
    ], ['Authorization' => "Bearer {$token}"])
        ->assertCreated()
        ->assertJsonPath('type', 'cni')
        ->assertJsonPath('statut', 'en_attente');

    expect(UserDocument::count())->toBe(1);
});

it('accepte un pdf', function () {
    $token = $this->intervenant->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    postJson('/api/v1/documents', [
        'type' => 'justificatif',
        'document' => UploadedFile::fake()->create('diplome.pdf', 100, 'application/pdf'),
    ], ['Authorization' => "Bearer {$token}"])->assertCreated();
});

it('refuse un type de fichier non autorise', function () {
    $token = $this->intervenant->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    postJson('/api/v1/documents', [
        'type' => 'cni',
        'document' => UploadedFile::fake()->create('virus.exe', 10, 'application/x-msdownload'),
    ], ['Authorization' => "Bearer {$token}"])->assertUnprocessable();
});

it('liste uniquement ses propres documents', function () {
    UserDocument::create([
        'user_id' => $this->intervenant->id, 'type' => 'cni',
        'chemin' => 'users/x/doc.pdf', 'statut' => 'en_attente',
    ]);
    UserDocument::create([
        'user_id' => $this->tiers->id, 'type' => 'autre',
        'chemin' => 'users/y/doc.pdf', 'statut' => 'en_attente',
    ]);

    $token = $this->intervenant->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    getJson('/api/v1/documents', ['Authorization' => "Bearer {$token}"])
        ->assertOk()
        ->assertJsonCount(1, 'data');
});

it('interdit le telechargement a un tiers', function () {
    $doc = UserDocument::create([
        'user_id' => $this->intervenant->id, 'type' => 'cni',
        'chemin' => 'users/x/cni.jpg', 'statut' => 'en_attente',
    ]);
    Storage::disk('local')->put($doc->chemin, 'fake');

    $token = $this->tiers->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    getJson("/api/v1/documents/{$doc->id}/file", ['Authorization' => "Bearer {$token}"])
        ->assertForbidden();
});

it('permet a l admin de lister et decider les pieces', function () {
    $doc = UserDocument::create([
        'user_id' => $this->intervenant->id, 'type' => 'cni',
        'chemin' => 'users/x/cni.jpg', 'statut' => 'en_attente',
    ]);
    $token = $this->admin->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    getJson('/api/v1/admin/documents', ['Authorization' => "Bearer {$token}"])
        ->assertOk()
        ->assertJsonPath('data.0.id', $doc->id);

    postJson("/api/v1/admin/documents/{$doc->id}/decide", [
        'decision' => 'refusee',
        'motif_refus' => 'Document illisible',
    ], ['Authorization' => "Bearer {$token}"])
        ->assertOk()
        ->assertJsonPath('statut', 'refusee')
        ->assertJsonPath('motif_refus', 'Document illisible');
});

it('interdit la decision a un non-admin', function () {
    $doc = UserDocument::create([
        'user_id' => $this->intervenant->id, 'type' => 'cni',
        'chemin' => 'users/x/cni.jpg', 'statut' => 'en_attente',
    ]);
    $token = $this->intervenant->createToken('t')->plainTextToken;
    app('auth')->forgetGuards();

    postJson("/api/v1/admin/documents/{$doc->id}/decide", ['decision' => 'acceptee'], ['Authorization' => "Bearer {$token}"])
        ->assertForbidden();
});
