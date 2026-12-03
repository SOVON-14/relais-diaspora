<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MissionStep extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['mission_id', 'auteur_id', 'type', 'commentaire', 'chemin_photo', 'position'];

    public function mission(): BelongsTo
    {
        return $this->belongsTo(Mission::class);
    }

    public function auteur(): BelongsTo
    {
        return $this->belongsTo(User::class, 'auteur_id');
    }
}
