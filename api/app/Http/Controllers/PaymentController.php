<?php

namespace App\Http\Controllers;

use App\Models\Mission;
use App\Models\Payment;
use App\Models\PaymentEntry;
use App\Services\Notificateur;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class PaymentController extends Controller
{
    public function __construct(private Notificateur $notifs) {}

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'mission_id' => ['required', 'integer', 'exists:missions,id'],
            'cle_idempotence' => ['required', 'string', 'max:64'],
        ]);

        $mission = Mission::with('offer')->findOrFail($data['mission_id']);
        $user = $request->user();

        abort_unless($mission->client_id === $user->id || in_array($user->role, ['responsable', 'admin'], true), 403);

        // Idempotence : une mission n'a qu'un paiement (contrainte unique) ;
        // un double appel renvoie l'existant au lieu d'en creer un second.
        $payment = Payment::where('mission_id', $mission->id)->first();

        if ($payment) {
            return response()->json($payment->load('entries'), 200);
        }

        try {
            $payment = Payment::create([
                'mission_id' => $mission->id,
                'montant' => $mission->offer->prix,
                'statut' => 'initie',
                'idempotency_key' => $data['cle_idempotence'],
            ]);

            return response()->json($payment->load('entries'), 201);
        } catch (QueryException $e) {
            // Concurrence : l'unicite mission_id a rejete le doublon → renvoyer l'existant.
            $driverCode = (int) ($e->errorInfo[1] ?? 0);
            abort_unless(in_array($driverCode, [19, 23505], true), 500);

            $payment = Payment::where('mission_id', $mission->id)->firstOrFail();

            return response()->json($payment->load('entries'), 200);
        }
    }

    public function show(Request $request, Payment $payment): JsonResponse
    {
        $this->authorizeParticipant($payment, $request->user());

        return response()->json([
            'payment' => $payment,
            'entries' => $payment->entries()->latest('id')->get(),
        ]);
    }

    public function confirmReception(Request $request, Payment $payment): JsonResponse
    {
        $user = $request->user();
        abort_unless($payment->mission->client_id === $user->id, 403);
        abort_unless($payment->statut === 'sequestre', 409);

        $data = $request->validate([
            'code_remise' => ['required', 'string', 'regex:/^[0-9]{6}$/'],
        ]);

        $hash = $payment->mission->code_remise_hash;
        abort_unless($hash && hash_equals($hash, hash('sha256', $data['code_remise'])), 422, 'Code de remise invalide.');

        DB::transaction(function () use ($payment) {
            $payment->update([
                'statut' => 'versement_envoye',
                'preuve_remise' => 'REMISE-'.now()->format('YmdHis'),
            ]);
            $this->journaliser($payment, 'deblocage', 'Code de remise verifie par le client');
        });

        $this->notifs->envoyer(
            $payment->mission->intervenant,
            'Remise confirmée par le client',
            'Le client a vérifié votre code de remise. Merci de confirmer le versement depuis l\'application pour clôturer la mission.'
        );

        return response()->json($payment->fresh('entries'));
    }

    public function confirmPayout(Request $request, Payment $payment): JsonResponse
    {
        $user = $request->user();
        abort_unless($payment->mission->intervenant_id === $user->id, 403);
        abort_unless($payment->statut === 'versement_envoye', 409);

        DB::transaction(function () use ($payment) {
            $payment->update(['statut' => 'cloture', 'cloturee_at' => now()]);
            $payment->mission->update(['statut' => 'confirmee', 'cloturee_at' => now()]);
            $this->journaliser($payment, 'credit', 'Versement confirme par l\'intervenant');
        });

        $mission = $payment->mission;
        foreach ([$mission->client, $mission->intervenant] as $participant) {
            $this->notifs->envoyer(
                $participant,
                'Mission clôturée',
                'La mission est terminée et le versement a été effectué. Vous pouvez laisser un avis depuis l\'application.'
            );
        }

        return response()->json($payment->fresh('entries'));
    }

    public function dispute(Request $request, Payment $payment): JsonResponse
    {
        $user = $request->user();
        $mission = $payment->mission;
        $participant = in_array($user->id, [$mission->client_id, $mission->intervenant_id], true)
            || in_array($user->role, ['responsable', 'admin'], true);
        abort_unless($participant, 403);
        abort_unless(in_array($payment->statut, ['sequestre', 'attente_confirmation'], true), 409);

        $data = $request->validate(['motif' => ['required', 'string', 'max:1000']]);

        DB::transaction(function () use ($payment, $mission, $data) {
            $payment->update(['statut' => 'litige']);
            $mission->update(['statut' => 'litige']);
            $this->journaliser($payment, 'blocage', 'Litige ouvert : '.mb_substr($data['motif'], 0, 200));
        });

        $mission = $payment->mission;
        foreach ([$mission->client, $mission->intervenant] as $participant) {
            $this->notifs->envoyer(
                $participant,
                'Un litige a été ouvert',
                'Un litige a été ouvert sur votre mission. Notre équipe d\'arbitrage va examiner le dossier.'
            );
        }

        return response()->json($payment->fresh('entries'));
    }

    /**
     * Webhook PSP simule — endpoint public, authentifie par signature HMAC.
     */
    public function webhook(Request $request): JsonResponse
    {
        $corps = $request->getContent();
        $signature = (string) $request->header('X-PSP-Signature', '');
        $timestamp = (string) $request->header('X-PSP-Timestamp', '');

        $secret = (string) config('services.psp.secret', env('PSP_SECRET', ''));

        // Skew maximal : 5 minutes (anti-rejeu).
        if (abs(time() - (int) $timestamp) > 300) {
            return response()->json(['message' => 'Timestamp hors fenetre.'], 401);
        }

        $attendu = hash_hmac('sha256', $timestamp.'.'.$corps, $secret);
        if (! hash_equals($attendu, $signature)) {
            return response()->json(['message' => 'Signature invalide.'], 401);
        }

        $data = $request->validate([
            'event_id' => ['required', 'string', 'max:100'],
            'payment_ref' => ['required', 'string', 'max:100'],
            'event' => ['required', 'in:fonds_reçus,echec,remboursement'],
            'montant' => ['required', 'integer', 'min:1'],
        ]);

        // Anti-rejeu : un event_id n'est traite qu'une fois.
        if (! Cache::add("psp_event:{$data['event_id']}", true, now()->addDay())) {
            return response()->json(['message' => 'Evenement deja traite.'], 200);
        }

        $payment = Payment::find($data['payment_ref']);
        if (! $payment) {
            return response()->json(['message' => 'Paiement inconnu.'], 422);
        }

        DB::transaction(function () use ($payment, $data) {
            match ($data['event']) {
                'fonds_reçus' => $this->surFondsRecus($payment, $data),
                'echec' => $this->journaliser($payment, 'debit', 'Echec PSP : '.$data['event_id']),
                'remboursement' => $this->surRemboursement($payment, $data),
            };
        });

        // Notification apres commit : le statut "sequestre" est deja visible.
        if ($data['event'] === 'fonds_reçus' && $payment->fresh()->statut === 'sequestre') {
            $mission = $payment->mission;
            $this->notifs->envoyer(
                $mission->intervenant,
                'Fonds séquestrés',
                "Le paiement de la mission #{$mission->id} est séquestré. "
                    .'Il sera versé après la confirmation de remise par le client.'
            );
        }

        return response()->json(['message' => 'evenement traite']);
    }

    private function surFondsRecus(Payment $payment, array $data): void
    {
        if (! in_array($payment->statut, ['initie', 'attente_fonds'], true)) {
            return;
        }
        $payment->update(['statut' => 'sequestre']);
        $this->journaliser($payment, 'blocage', 'Webhook fonds_reçus '.$data['event_id']);
    }

    private function surRemboursement(Payment $payment, array $data): void
    {
        if ($payment->statut === 'cloture') {
            return;
        }
        $payment->update(['statut' => 'cloture', 'cloturee_at' => now()]);
        $this->journaliser($payment, 'debit', 'Remboursement PSP '.$data['event_id']);
    }

    private function journaliser(Payment $payment, string $sens, string $motif): void
    {
        PaymentEntry::create([
            'payment_id' => $payment->id,
            'sens' => $sens,
            'montant' => $payment->montant,
            'reference' => 'WEBHOOK-'.strtoupper(uniqid()),
            'motif' => $motif,
        ]);
    }

    private function authorizeParticipant(Payment $payment, $user): void
    {
        $mission = $payment->mission;
        $ok = in_array($user->id, [$mission->client_id, $mission->intervenant_id], true)
            || in_array($user->role, ['responsable', 'admin'], true);

        abort_unless($ok, 403);
    }
}
