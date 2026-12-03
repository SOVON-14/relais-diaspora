<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class GeoSeeder extends Seeder
{
    public function run(): void
    {
        $pays = [
            ['iso_code' => 'TG', 'nom' => 'Togo'],
            ['iso_code' => 'FR', 'nom' => 'France'],
        ];

        foreach ($pays as $p) {
            DB::table('pays')->updateOrInsert(['iso_code' => $p['iso_code']], $p + ['created_at' => now(), 'updated_at' => now()]);
        }

        $togoId = DB::table('pays')->where('iso_code', 'TG')->value('id');
        $franceId = DB::table('pays')->where('iso_code', 'FR')->value('id');

        $villes = [
            ['pays_id' => $togoId, 'nom' => 'Lomé'],
            ['pays_id' => $franceId, 'nom' => 'Paris'],
        ];

        foreach ($villes as $v) {
            DB::table('villes')->updateOrInsert(
                ['pays_id' => $v['pays_id'], 'nom' => $v['nom']],
                $v + ['created_at' => now(), 'updated_at' => now()]
            );
        }

        $lomeId = DB::table('villes')->where('pays_id', $togoId)->where('nom', 'Lomé')->value('id');
        $parisId = DB::table('villes')->where('pays_id', $franceId)->where('nom', 'Paris')->value('id');

        $quartiers = [
            $lomeId => ['Bè', 'Adidogomé', 'Hedzranawoé', 'Attiégou', 'Weto', 'Akodessewa', 'Agoè', 'Bè-Kpota', 'Les Cocotiers'],
            $parisId => ['11e arrondissement', '18e arrondissement', '20e arrondissement'],
        ];

        foreach ($quartiers as $villeId => $noms) {
            foreach ($noms as $nom) {
                DB::table('quartiers')->updateOrInsert(
                    ['ville_id' => $villeId, 'nom' => $nom],
                    ['ville_id' => $villeId, 'nom' => $nom, 'created_at' => now(), 'updated_at' => now()]
                );
            }
        }
    }
}
