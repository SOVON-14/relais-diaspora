<?php

namespace App\Http\Controllers;

use App\Models\Pays;
use App\Models\Quartier;
use App\Models\Ville;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LocationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', 'in:pays,ville,quartier'],
            'parent_id' => ['nullable', 'integer'],
        ]);

        $items = match ($data['type']) {
            'pays' => Pays::query()->orderBy('nom')->get(['id', 'nom', 'iso_code']),
            'ville' => Ville::query()
                ->when($data['parent_id'] ?? null, fn ($q, $id) => $q->where('pays_id', $id))
                ->orderBy('nom')->get(['id', 'pays_id', 'nom']),
            'quartier' => Quartier::query()
                ->when($data['parent_id'] ?? null, fn ($q, $id) => $q->where('ville_id', $id))
                ->orderBy('nom')->get(['id', 'ville_id', 'nom']),
        };

        return response()->json(['data' => $items]);
    }
}
