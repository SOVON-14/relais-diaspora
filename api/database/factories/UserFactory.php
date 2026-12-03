<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'pseudonyme' => fake()->unique()->userName(),
            'email' => fake()->unique()->safeEmail(),
            'password' => static::$password ??= Hash::make('password'),
            'role' => 'client',
            'statut' => 'valide',
            'consentement_le' => now(),
            'langue' => 'fr',
            'remember_token' => Str::random(10),
        ];
    }

    public function intervenant(): static
    {
        return $this->state(fn () => ['role' => 'intervenant', 'statut' => 'valide']);
    }

    public function responsable(): static
    {
        return $this->state(fn () => ['role' => 'responsable', 'statut' => 'valide']);
    }

    public function admin(): static
    {
        return $this->state(fn () => ['role' => 'admin', 'statut' => 'valide']);
    }
}
