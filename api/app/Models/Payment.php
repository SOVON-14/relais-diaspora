<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Payment extends Model
{
    protected $fillable = ['mission_id', 'montant', 'statut', 'idempotency_key', 'preuve_remise', 'cloturee_at'];

    protected function casts(): array
    {
        return ['cloturee_at' => 'datetime'];
    }

    public function mission(): BelongsTo
    {
        return $this->belongsTo(Mission::class);
    }

    public function entries(): HasMany
    {
        return $this->hasMany(PaymentEntry::class);
    }
}
