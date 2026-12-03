<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PaymentEntry extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['payment_id', 'sens', 'montant', 'reference', 'motif'];

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }
}
