<?php

namespace App\Http\Controllers;

use App\Models\Mission;
use App\Models\MissionStep;
use App\Services\ContactDetector;
use App\Services\Notificateur;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MissionController extends Controller
{
    public function __construct(private ContactDetector $detecteur, private Notificateur $notifs) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Mission::query()
            ->with(['request:id,titre,type', 'intervenant:id,pseudonyme', 'client:id,pseudonyme', 'payment'])
            ->when($request->query('statut'), fn ($q, $v) => $q->where('statut', $v))
            ->latest();

        if (in_array($user->role, ['responsable', 'admin'], true)) {
            // back-office : toutes les missions
        } else {
            $query->where(fn ($q) => $q->where('client_id', $user->id)->orWhere('intervenant_id', $user->id));
        }

        $missions = $query->paginate(min((int) $request->query('per_page', 15), 50));

        return response()->json([
            'data' => $missions->getCollection(),
            'meta' => [
                'current_page' => $missions->currentPage(),
                'last_page' => $missions->lastPage(),
                'total' => $missions->total(),
            ],
        ]);
    }

    public function show(Request $request, Mission $mission): JsonResponse
    {
        $this->authorizeParticipant($mission, $request->user());

        return response()->json([
            'mission' => $mission->load(['request.quartier', 'offer', 'client:id,pseudonyme', 'intervenant:id,pseudonyme', 'payment.entries']),
            'steps' => $mission->steps()->with('auteur:id,pseudonyme')->get(),
            'payment' => $mission->payment?->load('entries'),
            'review' => $mission->review?->load('auteur:id,pseudonyme'),
        ]);
    }

    public function storeStep(Request $request, Mission $mission): JsonResponse
    {
        $user = $request->user();
        $this->authorizeParticipant($mission, $user);

        $data = $request->validate([
            'type' => ['required', 'in:depart,etape,preuve,compte_rendu,litige'],
            'commentaire' => ['nullable', 'string'],
            'position' => ['required', 'integer', 'min:0'],
            'photo' => ['nullable', 'image', 'mimes:jpeg,png', 'max:5120'],
        ]);

        if (! empty($data['commentaire'])) {
            $data['commentaire'] = $this->detecteur->analyze($data['commentaire'])['masked'];
        }

        $chemin = null;
        if ($request->hasFile('photo')) {
            // EXIF supprimees par re-encodage ; disque prive, horodatage = created_at serveur.
            $chemin = $request->file('photo')->store("missions/{$mission->id}/preuves", 'local');
        }

        // Une etape "depart" demarre la mission.
        $demarrage = $data['type'] === 'depart' && $mission->statut === 'attribuee';
        if ($demarrage) {
            $mission->update(['statut' => 'en_cours']);
        }

        $step = MissionStep::create($data + [
            'mission_id' => $mission->id,
            'auteur_id' => $user->id,
            'chemin_photo' => $chemin,
        ]);

        if ($demarrage) {
            $this->notifs->envoyer(
                $mission->client,
                'Votre mission a démarré',
                "L'intervenant a quitté pour votre mission #{$mission->id}. "
                    .'Vous pouvez suivre son avancement en temps réel dans le chat et la frise.'
            );
        }

        return response()->json($step, 201);
    }

    public function remise(Request $request, Mission $mission): JsonResponse
    {
        $user = $request->user();
        abort_unless($mission->intervenant_id === $user->id, 403);
        abort_unless($mission->statut === 'en_cours', 409);

        $data = $request->validate([
            'code_remise' => ['required', 'string', 'regex:/^[0-9]{6}$/'],
        ]);

        $mission->update(['code_remise_hash' => hash('sha256', $data['code_remise'])]);

        return response()->json($mission);
    }

    private function authorizeParticipant(Mission $mission, $user): void
    {
        $ok = $mission->client_id === $user->id
            || $mission->intervenant_id === $user->id
            || in_array($user->role, ['responsable', 'admin'], true);

        abort_unless($ok, 403);
    }
}
