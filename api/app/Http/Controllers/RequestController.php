<?php

namespace App\Http\Controllers;

use App\Http\Requests\RequestStoreRequest;
use App\Models\RequestModel;
use App\Services\ContactDetector;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RequestController extends Controller
{
    public function __construct(private ContactDetector $detecteur) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = RequestModel::query()
            ->with('quartier')
            ->when($request->query('type'), fn ($q, $v) => $q->where('type', $v))
            ->when($request->query('statut'), fn ($q, $v) => $q->where('statut', $v))
            ->when($request->query('quartier_id'), fn ($q, $v) => $q->where('quartier_id', $v))
            ->when($request->query('q'), fn ($q, $v) => $q->where(fn ($w) => $w
                ->whereRaw('LOWER(titre) LIKE ?', ['%'.mb_strtolower($v).'%'])
                ->orWhereRaw('LOWER(description) LIKE ?', ['%'.mb_strtolower($v).'%'])))
            ->latest();

        if (! in_array($user->role, ['responsable', 'admin'], true)) {
            $query->where(fn ($q) => $q->where('statut', 'publiee')->orWhere('client_id', $user->id));
        }

        $requests = $query->paginate(min((int) $request->query('per_page', 15), 50));

        return response()->json([
            'data' => $requests->getCollection()->map(fn ($r) => $this->present($r, $user)),
            'meta' => [
                'current_page' => $requests->currentPage(),
                'last_page' => $requests->lastPage(),
                'total' => $requests->total(),
            ],
        ]);
    }

    public function store(RequestStoreRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['description'] = $this->detecteur->analyze($data['description'])['masked'];
        $data['lieu'] = $this->composerLieu($data);

        $model = RequestModel::create($data + [
            'client_id' => $request->user()->id,
            'statut' => ($data['brouillon'] ?? false) ? 'brouillon' : 'publiee',
        ]);

        return response()->json($this->present($model->load('quartier'), $request->user()), 201);
    }

    public function show(Request $request, RequestModel $demande): JsonResponse
    {
        $user = $request->user();
        $this->authorizeView($demande, $user);

        return response()->json([
            'request' => $this->present($demande->load('quartier'), $user),
            'offers' => $demande->offers()->with('intervenant:id,pseudonyme')->latest()->get(),
        ]);
    }

    public function update(RequestStoreRequest $request, RequestModel $demande): JsonResponse
    {
        abort_unless($demande->client_id === $request->user()->id, 403);
        abort_unless($demande->statut === 'brouillon', 409);

        $data = $request->validated();
        unset($data['brouillon'], $data['publier']);
        $data['lieu'] = $this->composerLieu($data);

        if ($request->boolean('publier')) {
            $demande->update($data + ['statut' => 'publiee']);
        } else {
            $demande->update($data);
        }

        return response()->json($this->present($demande->fresh('quartier'), $request->user()));
    }

    public function destroy(Request $request, RequestModel $demande): JsonResponse
    {
        abort_unless($demande->client_id === $request->user()->id, 403);
        abort_unless($demande->statut === 'brouillon', 409);

        $demande->delete();

        return response()->json(null, 204);
    }

    // La colonne `lieu` est NOT NULL : on la compose depuis quartier/ville/pays.
    private function composerLieu(array $data): string
    {
        $details = $data['details'] ?? [];
        $parties = array_filter([
            $data['quartier_nom'] ?? null,
            $details['ville'] ?? null,
            $details['pays'] ?? null,
        ]);

        return $parties ? implode(', ', $parties) : 'À préciser';
    }

    private function authorizeView(RequestModel $demande, $user): void
    {
        $visible = $demande->statut === 'publiee'
            || $demande->client_id === $user->id
            || in_array($user->role, ['responsable', 'admin'], true);

        abort_unless($visible, 403);
    }

    private function present(RequestModel $demande, $user): array
    {
        $data = $demande->toArray();

        // L'adresse d'une mission "maison" n'est visible qu'une fois attribuee.
        if ($demande->type === 'maison'
            && $demande->client_id !== $user->id
            && $demande->statut !== 'attribuee'
            && ! in_array($user->role, ['responsable', 'admin'], true)) {
            $data['details']['adresse'] = '***';
        }

        return $data;
    }
}
