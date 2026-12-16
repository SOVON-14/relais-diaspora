<?php

namespace App\Http\Controllers;

use App\Models\Mission;
use App\Models\Offer;
use App\Models\Payment;
use App\Models\PaymentEntry;
use App\Models\RequestModel;
use App\Services\ContactDetector;
use App\Services\Notificateur;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OfferController extends Controller
{
    public function __construct(private ContactDetector $detecteur, private Notificateur $notifs) {}

    public function store(Request $request, RequestModel $demande): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->role === 'intervenant' && $user->statut === 'valide', 403);
        abort_unless($demande->statut === 'publiee', 409);
        abort_unless($demande->client_id !== $user->id, 403);

        $data = $request->validate([
            'prix' => ['required', 'integer', 'min:1'],
            'delai' => ['required', 'string', 'max:100'],
            'message' => ['nullable', 'string'],
        ]);

        if ($demande->budget_plafond && $data['prix'] > $demande->budget_plafond) {
            return response()->json(['message' => 'Prix superieur au budget plafond.'], 422);
        }

        if (! empty($data['message'])) {
            $data['message'] = $this->detecteur->analyze($data['message'])['masked'];
        }

        $offer = Offer::create($data + [
            'request_id' => $demande->id,
            'intervenant_id' => $user->id,
            'statut' => 'proposee',
        ]);

        return response()->json($offer->load('intervenant:id,pseudonyme'), 201);
    }

    public function accept(Request $request, Offer $offer): JsonResponse
    {
        $demande = $offer->request;
        abort_unless($demande->client_id === $request->user()->id, 403);

        try {
            $result = DB::transaction(function () use ($offer, $demande) {
                // Verrous pessimistes : deux accepts simultanes se serialisent.
                $demande = RequestModel::whereKey($demande->id)->lockForUpdate()->firstOrFail();
                $offre = Offer::whereKey($offer->id)->lockForUpdate()->firstOrFail();

                if ($offre->statut !== 'proposee' || $demande->statut !== 'publiee') {
                    throw new \DomainException('Offre ou demande deja traitee.');
                }

                $offre->update(['statut' => 'acceptee']);
                $demande->offers()->where('id', '!=', $offre->id)->where('statut', 'proposee')
                    ->update(['statut' => 'refusee']);
                $demande->update(['statut' => 'attribuee']);

                $mission = Mission::create([
                    'request_id' => $demande->id,
                    'offer_id' => $offre->id,
                    'client_id' => $demande->client_id,
                    'intervenant_id' => $offre->intervenant_id,
                    'statut' => 'attribuee',
                    'adresse_visible_le' => $demande->type === 'maison' ? now() : null,
                ]);

                $payment = Payment::create([
                    'mission_id' => $mission->id,
                    'montant' => $offre->prix,
                    'statut' => 'initie',
                    'idempotency_key' => (string) Str::uuid(),
                ]);

                PaymentEntry::create([
                    'payment_id' => $payment->id,
                    'sens' => 'blocage',
                    'montant' => $offre->prix,
                    'reference' => 'SYS-INIT',
                    'motif' => 'Creation du sequestre a l\'acceptation de l\'offre',
                ]);

                return [$offre->fresh(), $mission];
            });
        } catch (\DomainException $e) {
            return response()->json(['message' => $e->getMessage()], 409);
        }

        [$offre, $mission] = $result;

        $this->notifs->envoyer(
            $mission->intervenant,
            'Votre offre a été acceptée',
            "Bonne nouvelle : votre offre pour « {$mission->request->titre} » a été acceptée. "
                .'La mission est créée — vous pouvez la suivre et la démarrer depuis l\'application.'
        );

        return response()->json(['offer' => $offre, 'mission' => $mission]);
    }

    public function withdraw(Request $request, Offer $offer): JsonResponse
    {
        abort_unless($offer->intervenant_id === $request->user()->id, 403);

        if ($offer->statut !== 'proposee') {
            return response()->json(['message' => 'Offre deja traitee.'], 409);
        }

        $offer->update(['statut' => 'retiree']);

        return response()->json($offer);
    }
}
