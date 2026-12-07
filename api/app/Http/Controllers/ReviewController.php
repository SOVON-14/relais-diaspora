<?php

namespace App\Http\Controllers;

use App\Models\Alert;
use App\Models\Mission;
use App\Models\Review;
use App\Services\ContactDetector;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReviewController extends Controller
{
    public function __construct(private ContactDetector $detecteur) {}

    /**
     * Avis client apres cloture de la mission (1 par mission, note 1-5).
     * Le commentaire passe par le detecteur de contacts comme les messages.
     */
    public function store(Request $request, Mission $mission): JsonResponse
    {
        $user = $request->user();
        abort_unless($mission->client_id === $user->id, 403);
        abort_unless($mission->statut === 'confirmee', 409, 'Avis possible uniquement apres cloture de la mission.');
        abort_if($mission->review()->exists(), 409, 'Un avis existe deja pour cette mission.');

        $data = $request->validate([
            'note' => ['required', 'integer', 'min:1', 'max:5'],
            'commentaire' => ['nullable', 'string', 'max:1000'],
        ]);

        $commentaire = $data['commentaire'] ?? null;
        $resultat = $commentaire ? $this->detecteur->analyze($commentaire) : null;
        $flagged = $resultat['flagged'] ?? false;

        $review = DB::transaction(function () use ($mission, $user, $data, $commentaire, $resultat, $flagged) {
            $review = Review::create([
                'mission_id' => $mission->id,
                'auteur_id' => $user->id,
                'note' => $data['note'],
                'commentaire' => $flagged ? $resultat['masked'] : $commentaire,
                'created_at' => now(),
            ]);

            if ($flagged) {
                Alert::create([
                    'type' => 'contact_coordonnees',
                    'user_id' => $user->id,
                    'mission_id' => $mission->id,
                    'extrait' => mb_substr($resultat['masked'], 0, 140),
                    'score' => $resultat['score'],
                    'statut' => 'nouvelle',
                ]);
            }

            return $review;
        });

        return response()->json($review, 201);
    }
}
