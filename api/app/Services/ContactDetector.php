<?php

namespace App\Services;

class ContactDetector
{
    /**
     * Detecte les coordonnees directes (tel, email, whatsapp, reseaux)
     * dans un texte libre. Retourne la version masquee + un score.
     *
     * shortcut: stub sans regles — le detecteur complet (corpus 60 msgs,
     * rappel >= 90 %, precision >= 85 %) arrive au module messagerie J5.
     *
     * @return array{flagged: bool, score: float, masked: string}
     */
    public function analyze(string $texte): array
    {
        return ['flagged' => false, 'score' => 0.0, 'masked' => $texte];
    }
}
