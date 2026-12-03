<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Ville extends Model
{
    protected $fillable = ['pays_id', 'nom'];

    public function pays(): BelongsTo
    {
        return $this->belongsTo(Pays::class);
    }

    public function quartiers(): HasMany
    {
        return $this->hasMany(Quartier::class);
    }
}
