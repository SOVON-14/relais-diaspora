<?php

namespace App\Http\Controllers;

use App\Events\MessageSent;
use App\Models\Alert;
use App\Models\Message;
use App\Models\Mission;
use App\Services\ContactDetector;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MessageController extends Controller
{
    public function __construct(private ContactDetector $detecteur) {}

    public function index(Request $request, Mission $mission): JsonResponse
    {
        $this->authorizeParticipant($mission, $request->user());

        $messages = $mission->messages()
            ->with('auteur:id,pseudonyme')
            ->latest('created_at')
            ->latest('id')
            ->paginate(min((int) $request->query('per_page', 30), 50));

        return response()->json([
            'data' => $messages->getCollection()->reverse()->values(),
            'meta' => [
                'current_page' => $messages->currentPage(),
                'last_page' => $messages->lastPage(),
                'total' => $messages->total(),
            ],
        ]);
    }

    public function store(Request $request, Mission $mission): JsonResponse
    {
        $user = $request->user();
        $this->authorizeParticipant($mission, $user);

        $data = $request->validate([
            'contenu' => ['required', 'string', 'min:1', 'max:2000'],
        ]);

        $resultat = $this->detecteur->analyze($data['contenu']);

        $message = DB::transaction(function () use ($mission, $user, $data, $resultat) {
            $message = Message::create([
                'mission_id' => $mission->id,
                'auteur_id' => $user->id,
                'contenu' => $data['contenu'],
                'contenu_affiche' => $resultat['flagged'] ? $resultat['masked'] : $data['contenu'],
                'flag_contact' => $resultat['flagged'],
            ]);

            if ($resultat['flagged']) {
                Alert::create([
                    'type' => 'contact_coordonnees',
                    'user_id' => $user->id,
                    'mission_id' => $mission->id,
                    'message_id' => $message->id,
                    'extrait' => mb_substr($resultat['masked'], 0, 140),
                    'score' => $resultat['score'],
                    'statut' => 'nouvelle',
                ]);
            }

            return $message;
        });

        broadcast(new MessageSent($message->load('auteur:id,pseudonyme')))->toOthers();

        return response()->json($message, 201);
    }

    private function authorizeParticipant(Mission $mission, $user): void
    {
        $ok = $mission->client_id === $user->id
            || $mission->intervenant_id === $user->id
            || in_array($user->role, ['responsable', 'admin'], true);

        abort_unless($ok, 403);
    }
}
