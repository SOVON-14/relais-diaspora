<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RequestStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'client';
    }

    public function rules(): array
    {
        $type = $this->input('type');

        return [
            'type' => ['required', Rule::in(['course', 'service', 'maison', 'construction'])],
            'titre' => ['required', 'string', 'max:140'],
            'description' => ['required', 'string'],
            'lieu' => ['nullable', 'string', 'max:255'],
            'quartier_id' => ['nullable', 'exists:quartiers,id'],
            'budget_plafond' => ['nullable', 'integer', 'min:1'],
            'delai_souhaite' => ['nullable', 'string', 'max:100'],
            'details' => ['nullable', 'array'],
            'brouillon' => ['sometimes', 'boolean'],
            'publier' => ['sometimes', 'boolean'],
            'details.articles' => ['required_if:type,course', 'array'],
            'details.articles.*.nom' => ['required_with:details.articles', 'string'],
            'details.articles.*.quantite' => ['required_with:details.articles', 'integer', 'min:1'],
            'details.recu_achat' => ['boolean'],
            'details.date_souhaitee' => ['nullable', 'date'],
            'details.categorie' => ['required_if:type,service', Rule::in(['menage', 'bricolage', 'informatique', 'autre'])],
            'details.rendez_vous_le' => ['nullable', 'date'],
            'details.adresse_intervention' => ['nullable', 'string'],
            'details.periode_debut' => ['required_if:type,maison', 'date'],
            'details.periode_fin' => ['required_if:type,maison', 'date', 'after_or_equal:details.periode_debut'],
            'details.frequence_visite' => ['nullable', 'string'],
            'details.adresse' => ['nullable', 'string'],
            'details.chantier' => ['required_if:type,construction', 'string'],
            'details.devis_requis' => ['boolean'],
            'details.budget_prevu' => ['nullable', 'integer', 'min:1'],
            'details.jalons' => ['nullable', 'array'],
            'details.jalons.*' => ['string'],
            'details.photos_requises' => ['boolean'],
        ];
    }
}
