<?php

use App\Services\ContactDetector;

/**
 * Metriques du detecteur sur le corpus etiquette (tests/Corpus/*.txt).
 * contact_* = doit etre flagge, normal_* = ne doit pas.
 * Seuils CDC : rappel >= 0.90, precision >= 0.85.
 */
it('atteint les seuils rappel et precision sur le corpus', function () {
    $detecteur = new ContactDetector;
    $fichiers = glob(__DIR__.'/../Corpus/*.txt');

    expect($fichiers)->not->toBeEmpty();

    $tp = $fp = $fn = 0;

    foreach ($fichiers as $fichier) {
        $attendu = str_starts_with(basename($fichier), 'contact_');
        $detecte = $detecteur->analyze(trim((string) file_get_contents($fichier)))['flagged'];

        match (true) {
            $attendu && $detecte => $tp++,
            ! $attendu && $detecte => $fp++,
            $attendu && ! $detecte => $fn++,
            default => null,
        };
    }

    $positifs = $tp + $fn;
    $flagges = $tp + $fp;

    $rappel = $positifs > 0 ? $tp / $positifs : 0.0;
    $precision = $flagges > 0 ? $tp / $flagges : 0.0;

    expect($rappel)->toBeGreaterThanOrEqual(0.90)
        ->and($precision)->toBeGreaterThanOrEqual(0.85);
});
