<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'pseudonyme' => ['required', 'string', 'min:3', 'max:40', 'unique:users,pseudonyme'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['sometimes', Rule::in(['client', 'intervenant'])],
            'consentement' => ['required', 'accepted'],
            'langue' => ['sometimes', 'string', 'max:5'],
            'pays_nom' => ['nullable', 'string', 'max:100'],
            'ville_nom' => ['nullable', 'string', 'max:100'],
            'quartier_nom' => ['nullable', 'string', 'max:100'],
        ];
    }
}
