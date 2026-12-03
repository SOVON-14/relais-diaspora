<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Alert extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = [
        'type', 'user_id', 'mission_id', 'message_id', 'extrait', 'score',
        'statut', 'decision', 'created_at', 'traitee_at',
    ];

    protected function casts(): array
    {
        return [
            'score' => 'float',
            'created_at' => 'datetime',
            'traitee_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function mission(): BelongsTo
    {
        return $this->belongsTo(Mission::class);
    }

    public function message(): BelongsTo
    {
        return $this->belongsTo(Message::class);
    }
}
