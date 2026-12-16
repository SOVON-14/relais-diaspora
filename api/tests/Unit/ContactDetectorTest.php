<?php

use App\Services\ContactDetector;

it('detecte un email', function () {
    $r = (new ContactDetector)->analyze('Ecris moi sur jean.dupont@gmail.com stp');
    expect($r['flagged'])->toBeTrue()
        ->and($r['masked'])->not->toContain('gmail.com');
});

it('detecte un telephone international', function () {
    $r = (new ContactDetector)->analyze('Tu peux m appeler au +33612345678');
    expect($r['flagged'])->toBeTrue()
        ->and($r['masked'])->not->toContain('33612345678');
});

it('detecte un numero togolais +228', function () {
    $r = (new ContactDetector)->analyze('Mon numero 228 90 12 34 56');
    expect($r['flagged'])->toBeTrue();
});

it('detecte whatsapp', function () {
    $r = (new ContactDetector)->analyze('Ajoute moi sur whatsapp pour details');
    expect($r['flagged'])->toBeTrue();
});

it('detecte un pseudo reseau social', function () {
    $r = (new ContactDetector)->analyze('Mon insta c est @kossi_travail');
    expect($r['flagged'])->toBeTrue();
});

it('ne flag pas un message normal', function () {
    $r = (new ContactDetector)->analyze('Bonjour, pouvez-vous passer demain matin pour les courses ? Budget 5000 FCFA.');
    expect($r['flagged'])->toBeFalse();
});

it('ne flag pas un prix a 4 chiffres', function () {
    $r = (new ContactDetector)->analyze('Le devis est de 15000 FCFA pour la journee');
    expect($r['flagged'])->toBeFalse();
});

it('detecte un numero local avec mot-cle', function () {
    $r = (new ContactDetector)->analyze('Appelle moi au 90 12 34 56');
    expect($r['flagged'])->toBeTrue();
});

it('ne flag pas 8 chiffres sans mot-cle', function () {
    $r = (new ContactDetector)->analyze('La commande 90123456 est prete, reference interne');
    expect($r['flagged'])->toBeFalse();
});

it('detecte un mobile francais 06 sans mot-cle', function () {
    $r = (new ContactDetector)->analyze('contact moi 0697000000');
    expect($r['flagged'])->toBeTrue()
        ->and($r['masked'])->not->toContain('0697000000');
});

it('detecte un mobile francais 07 avec separateurs', function () {
    $r = (new ContactDetector)->analyze('Mon numero c est le 07 12 34 56 78');
    expect($r['flagged'])->toBeTrue();
});

it('detecte le prefixe 00228', function () {
    $r = (new ContactDetector)->analyze('Appelle au 00228 90 12 34 56');
    expect($r['flagged'])->toBeTrue()
        ->and($r['masked'])->not->toContain('90 12 34 56');
});

it('detecte un numero long avec mot-cle dispo', function () {
    $r = (new ContactDetector)->analyze('Je suis dispo au 912345678');
    expect($r['flagged'])->toBeTrue();
});

it('ne flag pas un grand montant sans mot-cle', function () {
    $r = (new ContactDetector)->analyze('Le montant total fait 150000000 FCFA');
    expect($r['flagged'])->toBeFalse();
});
