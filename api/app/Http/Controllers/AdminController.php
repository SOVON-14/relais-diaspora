<?php

namespace App\Http\Controllers;

use App\Models\Alert;
use App\Models\Payment;
use App\Models\PaymentEntry;
use App\Models\User;
use App\Models\UserDocument;
use App\Services\ContactDetector;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminController extends Controller
{
    public function __construct(private ContactDetector $detecteur) {}

    public function accounts(Request $request): JsonResponse
    {
        $users = User::query()
            ->where('role', 'intervenant')
            ->when($request->query('statut', 'en_attente'), fn ($q, $v) => $q->where('statut', $v))
            ->latest()
            ->paginate(min((int) $request->query('per_page', 15), 50));

        return response()->json([
            'data' => $users->getCollection(),
            'meta' => ['current_page' => $users->currentPage(), 'last_page' => $users->lastPage(), 'total' => $users->total()],
        ]);
    }

    public function validateAccount(Request $request, User $user): JsonResponse
    {
        abort_unless($user->role === 'intervenant', 409);
        abort_unless($user->statut === 'en_attente', 409);

        $data = $request->validate([
            'decision' => ['required', 'in:valide,rejete'],
            'motif_refus' => ['nullable', 'string', 'max:500'],
        ]);

        $user->update(['statut' => $data['decision']]);

        if ($data['decision'] === 'rejete' && ! empty($data['motif_refus'])) {
            logger()->info("Rejet intervenant {$user->id} : {$data['motif_refus']}");
        }

        return response()->json($user);
    }

    public function alerts(Request $request): JsonResponse
    {
        $alerts = Alert::query()
            ->with(['user:id,pseudonyme', 'mission:id,statut'])
            ->when($request->query('statut'), fn ($q, $v) => $q->where('statut', $v))
            ->latest()
            ->paginate(min((int) $request->query('per_page', 15), 50));

        return response()->json([
            'data' => $alerts->getCollection(),
            'meta' => ['current_page' => $alerts->currentPage(), 'last_page' => $alerts->lastPage(), 'total' => $alerts->total()],
        ]);
    }

    public function resolveAlert(Request $request, Alert $alert): JsonResponse
    {
        abort_unless($alert->statut !== 'traitee', 409);

        $data = $request->validate(['decision' => ['required', 'string', 'max:500']]);

        $alert->update([
            'statut' => 'traitee',
            'decision' => $data['decision'],
            'traitee_at' => now(),
        ]);

        return response()->json($alert);
    }

    public function disputes(Request $request): JsonResponse
    {
        $payments = Payment::query()
            ->where('statut', 'litige')
            ->with('mission:id,statut,client_id,intervenant_id')
            ->latest()
            ->paginate(min((int) $request->query('per_page', 15), 50));

        return response()->json([
            'data' => $payments->getCollection(),
            'meta' => ['current_page' => $payments->currentPage(), 'last_page' => $payments->lastPage(), 'total' => $payments->total()],
        ]);
    }

    public function decideDispute(Request $request, Payment $payment): JsonResponse
    {
        abort_unless($payment->statut === 'litige', 409);

        $data = $request->validate([
            'decision' => ['required', 'in:versement,remboursement'],
            'motif' => ['nullable', 'string', 'max:500'],
        ]);

        DB::transaction(function () use ($payment, $data) {
            $payment->update(['statut' => 'cloture', 'cloturee_at' => now()]);
            $payment->mission->update([
                'statut' => $data['decision'] === 'versement' ? 'confirmee' : 'annulee',
                'cloturee_at' => now(),
            ]);

            PaymentEntry::create([
                'payment_id' => $payment->id,
                'sens' => 'credit',
                'montant' => $payment->montant,
                'reference' => 'ADMIN-DECISION',
                'motif' => ($data['decision'] === 'versement' ? 'Versement intervenant' : 'Remboursement client')
                    .($data['motif'] ?? '' ? ' — '.$data['motif'] : ''),
            ]);
        });

        return response()->json($payment->fresh('entries'));
    }

    public function documents(Request $request): JsonResponse
    {
        $documents = UserDocument::query()
            ->with('user:id,pseudonyme')
            ->when($request->query('statut'), fn ($q, $v) => $q->where('statut', $v))
            ->latest()
            ->paginate(min((int) $request->query('per_page', 15), 50));

        return response()->json([
            'data' => $documents->getCollection(),
            'meta' => ['current_page' => $documents->currentPage(), 'last_page' => $documents->lastPage(), 'total' => $documents->total()],
        ]);
    }

    public function decideDocument(Request $request, UserDocument $document): JsonResponse
    {
        abort_unless($document->statut === 'en_attente', 409);

        $data = $request->validate([
            'decision' => ['required', 'in:acceptee,refusee'],
            'motif_refus' => ['nullable', 'string', 'max:500'],
        ]);

        $document->update([
            'statut' => $data['decision'],
            'motif_refus' => $data['decision'] === 'refusee' ? ($data['motif_refus'] ?? null) : null,
        ]);

        return response()->json($document);
    }

    /**
     * Metriques du detecteur sur le corpus etiquette (tests/Corpus) :
     * fichiers `contact_*` = doivent etre flagges, `normal_*` = ne doivent pas.
     */
    public function metrics(): JsonResponse
    {
        $corpus = base_path('tests/Corpus');
        $fichiers = is_dir($corpus) ? glob($corpus.'/*.txt') : [];

        $tp = $fp = $fn = 0;
        $dernier = null;

        foreach ($fichiers as $fichier) {
            $nom = basename($fichier);
            $attendu = str_starts_with($nom, 'contact_');
            $detecte = $this->detecteur->analyze((string) file_get_contents($fichier))['flagged'];

            if ($attendu && $detecte) {
                $tp++;
            } elseif (! $attendu && $detecte) {
                $fp++;
            } elseif ($attendu && ! $detecte) {
                $fn++;
            }

            $dernier = max($dernier ?? 0, filemtime($fichier));
        }

        $positifs = $tp + $fn;
        $flagges = $tp + $fp;

        return response()->json([
            'rappel' => $positifs > 0 ? round($tp / $positifs, 3) : null,
            'precision' => $flagges > 0 ? round($tp / $flagges, 3) : null,
            'corpus_size' => count($fichiers),
            'dernier_run_le' => $dernier ? date('c', $dernier) : null,
        ]);
    }
}
