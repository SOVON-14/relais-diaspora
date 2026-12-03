<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DemoUsersSeeder extends Seeder
{
    public function run(): void
    {
        $lomeId = DB::table('villes')->where('nom', 'Lomé')->value('id');
        $parisId = DB::table('villes')->where('nom', 'Paris')->value('id');
        $togoId = DB::table('pays')->where('iso_code', 'TG')->value('id');
        $franceId = DB::table('pays')->where('iso_code', 'FR')->value('id');
        $quartierBep = DB::table('quartiers')->where('ville_id', $lomeId)->where('nom', 'Bè')->value('id');
        $quartier18 = DB::table('quartiers')->where('ville_id', $parisId)->where('nom', '18e arrondissement')->value('id');

        $motDePasse = Hash::make('password');

        $users = [
            [
                'pseudonyme' => 'client_demo',
                'email' => 'client@relais-diaspora.local',
                'role' => 'client',
                'statut' => 'valide',
                'pays_id' => $franceId,
                'ville_id' => $parisId,
                'quartier_id' => $quartier18,
            ],
            [
                'pseudonyme' => 'intervenant_demo',
                'email' => 'intervenant@relais-diaspora.local',
                'role' => 'intervenant',
                'statut' => 'valide',
                'pays_id' => $togoId,
                'ville_id' => $lomeId,
                'quartier_id' => $quartierBep,
            ],
            [
                'pseudonyme' => 'responsable_demo',
                'email' => 'responsable@relais-diaspora.local',
                'role' => 'responsable',
                'statut' => 'valide',
            ],
            [
                'pseudonyme' => 'admin_demo',
                'email' => 'admin@relais-diaspora.local',
                'role' => 'admin',
                'statut' => 'valide',
            ],
        ];

        foreach ($users as $u) {
            User::updateOrCreate(
                ['email' => $u['email']],
                $u + [
                    'password' => $motDePasse,
                    'consentement_le' => now(),
                    'langue' => 'fr',
                ]
            );
        }
    }
}
