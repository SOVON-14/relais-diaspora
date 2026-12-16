<?php

namespace App\Services;

use App\Mail\EvenementMail;
use App\Models\User;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class Notificateur
{
    /**
     * Envoie une notification email metier.
     * Un echec d'envoi ne doit jamais casser le flux metier : on logue et on continue.
     */
    public function envoyer(User $destinataire, string $titre, string $message): void
    {
        try {
            Mail::to($destinataire->email)->send(new EvenementMail($titre, $message));
        } catch (\Throwable $e) {
            Log::warning("Notification email echouee pour {$destinataire->email} : {$e->getMessage()}");
        }
    }
}
