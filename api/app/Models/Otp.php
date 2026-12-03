<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Otp extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['user_id', 'email', 'objet', 'code_hash', 'expire_le', 'consomme_le', 'tentatives'];

    protected function casts(): array
    {
        return [
            'expire_le' => 'datetime',
            'consomme_le' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
