<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class RequestModel extends Model
{
    protected $table = 'requests';

    protected $fillable = [
        'client_id', 'type', 'titre', 'description', 'lieu', 'quartier_id', 'quartier_nom',
        'budget_plafond', 'delai_souhaite', 'statut', 'details',
    ];

    protected function casts(): array
    {
        return ['details' => 'array'];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(User::class, 'client_id');
    }

    public function quartier(): BelongsTo
    {
        return $this->belongsTo(Quartier::class);
    }

    public function offers(): HasMany
    {
        return $this->hasMany(Offer::class, 'request_id');
    }

    public function mission(): HasOne
    {
        return $this->hasOne(Mission::class, 'request_id');
    }
}
