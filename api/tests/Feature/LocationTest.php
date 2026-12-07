<?php

use App\Models\Pays;
use App\Models\Ville;
use Database\Seeders\GeoSeeder;

use function Pest\Laravel\getJson;
use function Pest\Laravel\seed;

beforeEach(fn () => seed(GeoSeeder::class));

it('liste les pays', function () {
    getJson('/api/v1/locations?type=pays')
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonFragment(['nom' => 'Togo']);
});

it('liste les villes dependantes d un pays', function () {
    $togoId = Pays::where('iso_code', 'TG')->value('id');

    getJson("/api/v1/locations?type=ville&parent_id={$togoId}")
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonFragment(['nom' => 'Lomé']);
});

it('liste les quartiers dependants d une ville', function () {
    $lomeId = Ville::where('nom', 'Lomé')->value('id');

    getJson("/api/v1/locations?type=quartier&parent_id={$lomeId}")
        ->assertOk()
        ->assertJsonCount(9, 'data');
});

it('exige le parametre type', function () {
    getJson('/api/v1/locations')->assertUnprocessable();
});
