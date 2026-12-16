<?php

namespace App\Services;

class ContactDetector
{
    /**
     * Detecte les coordonnees directes dans un texte libre (regles, ADR-04).
     * Cible : rappel >= 90 %, precision >= 85 % sur le corpus de 60 messages.
     *
     * Regles :
     *  - email                                      -> score 0,95
     *  - tel type +228 / international (+XX…)       -> score 0,90
     *  - 8 chiffres colles/s epares SEULEMENT si un
     *    mot-cle de contact est present             -> score 0,90 (0,60 sinon)
     *  - whatsapp / wa.me / reseaux (@handle, fb…)  -> score 0,90
     *
     * Seuil de flag : score >= 0,70.
     *
     * @return array{flagged: bool, score: float, masked: string}
     */
    public function analyze(string $texte): array
    {
        $score = 0.0;
        $masked = $texte;

        // Emails
        if (preg_match('/[\w.+-]+@[\w-]+\.[\w.]+/', $masked)) {
            $score = max($score, 0.95);
            $masked = preg_replace('/[\w.+-]+@[\w-]+\.[\w.]+/', '***', $masked);
        }

        // Telephones internationaux (+33…, +228…) — separateurs toleres
        if (preg_match('/\+\d{1,3}(?:[\s.\-]?\d){7,14}/', $masked)) {
            $score = max($score, 0.90);
            $masked = preg_replace('/\+\d{1,3}(?:[\s.\-]?\d){7,14}/', '***', $masked);
        }

        // Format togolais +228 sans +
        if (preg_match('/\b228[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}\b/', $masked)) {
            $score = max($score, 0.90);
            $masked = preg_replace('/\b228[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}\b/', '***', $masked);
        }

        // Prefixe international 00228 (equivalent de +228 sans +)
        if (preg_match('/\b00228[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}\b/', $masked)) {
            $score = max($score, 0.90);
            $masked = preg_replace('/\b00228[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}\b/', '***', $masked);
        }

        // Mobile français 06/07 (10 chiffres) — prefixe tres specifique,
        // credible sans mot-cle (la diaspora ecrit souvent ses numeros FR).
        if (preg_match('/\b0[67][\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}\b/', $masked)) {
            $score = max($score, 0.90);
            $masked = preg_replace('/\b0[67][\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}\b/', '***', $masked);
        }

        // WhatsApp / liens de contact directs
        if (preg_match('/\b(whatsapp|whats\s?app|wa\.me|watsapp)\b/i', $masked)
            || preg_match('/\bwa\s*[:=]?\s*\+?\d/i', $masked)) {
            $score = max($score, 0.90);
            $masked = preg_replace('/\b(whatsapp|whats\s?app|wa\.me)\b/i', '***', $masked);
        }

        // Reserves sociaux / pseudo
        if (preg_match('/\b(facebook|fb|instagram|insta|telegram|snapchat|tiktok)\b[\s:=-]*@?[\w.]+/i', $masked)
            || preg_match('/@[\w.]{3,}/', $masked)) {
            $score = max($score, 0.90);
            $masked = preg_replace('/\b(facebook|fb|instagram|insta|telegram|snapchat|tiktok)\b[\s:=-]*@?[\w.]+/i', '***', $masked);
            $masked = preg_replace('/@[\w.]{3,}/', '***', $masked);
        }

        // Numero local a 8 chiffres : seulement credible avec mot-cle de contact,
        // pour ne pas flagger les prix/budgets ("5000 FCFA", "2 sacs de riz").
        $motCle = preg_match('/\b(appelle|appeler|appelez|appel|numero|numéro|tel|tél|phone|contact|contacte|contactez|joindre|joint|ecris|écris|ecrivez|message sur|mp|dispo|disponible|rappelle|rappeler)\b/i', $texte);
        if (preg_match('/\b\d{2}[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}\b/', $masked)) {
            $score = max($score, $motCle ? 0.90 : 0.60);
            if ($motCle) {
                $masked = preg_replace('/\b\d{2}[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}\b/', '***', $masked);
            }
        }

        // Numero long 9-10 chiffres (formats varies) : meme logique mot-cle,
        // pour couvrir les ecritures sans separateur ni indicatif.
        if (preg_match('/\b\d{9,10}\b/', $masked)) {
            $score = max($score, $motCle ? 0.90 : 0.60);
            if ($motCle) {
                $masked = preg_replace('/\b\d{9,10}\b/', '***', $masked);
            }
        }

        return [
            'flagged' => $score >= 0.70,
            'score' => $score,
            'masked' => $masked,
        ];
    }
}
